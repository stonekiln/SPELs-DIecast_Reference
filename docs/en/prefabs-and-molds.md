---
title: Prefabs, Molds & Preview (Mold, Factory, and View Preview)
description: How to choose between Factory / PooledFactory / direct scene placement, the [MoldArgument] contract, the Editor view preview with ViewBinding, and MoldObjects.Load.
---

# Prefabs, Molds & Preview (Mold, Factory, and View Preview)

`DIecast.Prefabs` treats a Prefab as a typed-argument template (`Mold`) and provides three patterns, **create every time (`Factory`), reuse from a pool (`PooledFactory`), and direct scene placement**, plus an Editor view preview.

---

## Which Way to Create: The Three-Pattern Selection Table

| What you want to do | What to use | How arguments are passed | Behavior at the end (`EndRequest`) |
|---|---|---|---|
| **Create only when needed and destroy it when done** (confirmation dialogs and so on) | `Factory<TDelegate>` | `factory.Spawn(arg1, ...)` (non-serializable types are fine) | The whole `GameObject` is `Destroy`ed |
| **Show and hide it many times and reuse it** (notification banners, items, enemies, and so on) | `PooledFactory<TDelegate>` | `pool.Spawn(arg1, ...)` (non-serializable types are fine) | Hidden and returned to the pool (no `Instantiate`/`Build` from the second time on) |
| **Place it in the scene from the start at a fixed position** (HUD foundations, stage management, and so on) | A `Mold` placed directly in the scene | Entered in the `MoldMetadata` Inspector in the scene (serializable types only) | `Destroy` (not pooled) |

Note: a component inside a created instance does not need to know which way it was created. To end, it always just sends `hub.End.OnNext(new EndRequest())`.

---

## 1. One Working Set: Mold Definition → Factory Creation → ViewBinding Preview

Using the same `BannerContent` argument type, this is a configuration that works end to end, from the **Mold's scope type, the View component, and the Spawner to a dialog with a `Func` return value**.

### ① The Argument Type, Scope Type, and View Component (`Notices/Banner.prefab`)

1. Create `Assets/DIecastMolds/Notices/Banner.prefab`.
2. On the `MoldMetadata` on the root, choose `NoticeBannerLifetime` as the scope type.
3. Attach `NoticeBannerView` and any UI components to the children (keep one `MonoBehaviour` per class per file).

```csharp
// NoticeTypes.cs
using System;
using UnityEngine;

namespace MyApp.Notices
{
    [Serializable]
    public struct BannerContent
    {
        public string Title;
        public Color AccentColor;
    }

    // An example handle returned to the caller through the Func return value (registered in the child scope of another Mold and returned)
    public sealed class NoticeDialogHandle
    {
        public string DialogId { get; }
        public NoticeDialogHandle(string dialogId) => DialogId = dialogId;
    }
}
```

```csharp
// NoticeBannerLifetime.cs
using DIecast.Prefabs;
using DIecast.Scopes;

namespace MyApp.Notices
{
    [MoldArgument(typeof(BannerContent))]
    public sealed class NoticeBannerLifetime : LifetimeObject
    {
        protected override void Install(ContainerInstaller installer)
        {
        }

        protected override void Register(ComponentRegister register)
        {
            register.ComponentInChild<NoticeBannerView>();
        }
    }
}
```

```csharp
// NoticeBannerView.cs
using DIecast.Lifetimes;
using DIecast.Scopes;
using UnityEngine;

namespace MyApp.Notices
{
    public sealed class NoticeBannerView : MonoBehaviour, IInjectable, IViewBindable
    {
        BannerContent content;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out content);
        }

        // One definition serves both the display update at run time and the Editor preview
        public ViewBinding View => ViewBinding.Of(
            source: () => content,
            update: value =>
            {
                // Apply it to a TMP_Text or any UI
                Debug.Log($"[Banner] {value.Title} ({value.AccentColor})");
            });
    }
}
```

### ② `ILifetimeSpawner` and `Factory` / `PooledFactory`

Whether there is a pool is decided by the field's type (`Factory` or `PooledFactory`). The `Notices/ModalDialog.prefab` side has `[MoldArgument(typeof(BannerContent))]` and registers a `NoticeDialogHandle` in its child scope's `Install`, such as `builder.RegisterInstance(new NoticeDialogHandle("modal"))`.

```csharp
// NoticeDirector.cs (placed in the scene or as a component of a parent Mold)
using System;
using DIecast.Prefabs;
using UnityEngine;

namespace MyApp.Notices
{
    public sealed class NoticeDirector : MonoBehaviour, ILifetimeSpawner
    {
        // Not pooled: creates a new instance on every Spawn and returns the NoticeDialogHandle resolved from the child scope
        [Mold("Notices/ModalDialog")]
        Factory<Func<BannerContent, NoticeDialogHandle>> dialogFactory;

        // Pooled reuse: maxRetained is the upper limit of waiting instances (default 64, must be 1 or more)
        [Mold("Notices/Banner")]
        PooledFactory<Action<BannerContent>> bannerPool;

        public void SpawnConfigure(SpawnerBuilder builder)
        {
            builder.Register().Inject(out dialogFactory);
            builder.Register().Inject(out bannerPool, maxRetained: 32);
        }

        public void ShowBanner(string title, Color color)
        {
            bannerPool.Spawn(new BannerContent { Title = title, AccentColor = color });
        }

        public NoticeDialogHandle OpenModal(BannerContent content)
        {
            return dialogFactory.Spawn(content);
        }
    }
}
```

### The Contract Rules for `[MoldArgument]` and `TDelegate`

- **Number of arguments**: **0 to 3** (bundle 4 or more into one `struct`, and make the bundled type serializable; see "Make Argument Types Serializable Where Possible" below).
- **No duplicate types**: because the DI container resolves by type, you cannot specify the same type twice (for example two `int`s). Wrap each in a type that carries its meaning.
- **Reserved types**: `LifetimeArguments` and `LifecycleEventHub` cannot be specified.
- **Matching the type sets**: the set of types in `[MoldArgument]` and the set of the `Factory` delegate's argument types are checked for a match at Rebuild, before Play, and before builds (a different order is allowed).

| Number of arguments | No return value (`Action` family) | With a return value (`Func` family) |
|---|---|---|
| **0 arguments** | `Action` | `Func<TResult>` |
| **1 argument** | `Action<T1>` | `Func<T1, TResult>` |
| **2 arguments** | `Action<T1, T2>` | `Func<T1, T2, TResult>` |
| **3 arguments** | `Action<T1, T2, T3>` | `Func<T1, T2, T3, TResult>` |

- **The `Func` return value**: it is `Resolve<TResult>()`ed from the child scope right after the 7-phase start of use completes. If it is not registered and this fails, the created instance is destroyed automatically and an exception is thrown.
- **When one Spawner has several Factory fields of the same type**: tell them apart by passing `nameof(field name)` as the second argument of `Inject`.

```csharp
[Mold("Notices/InfoBanner")] PooledFactory<Action<BannerContent>> infoBanner;
[Mold("Notices/WarnBanner")] PooledFactory<Action<BannerContent>> warnBanner;

public void SpawnConfigure(SpawnerBuilder builder)
{
    builder.Register().Inject(out infoBanner, nameof(infoBanner), maxRetained: 16);
    builder.Register().Inject(out warnBanner, nameof(warnBanner), maxRetained: 8);
}
```

### Make Argument Types Serializable Where Possible {#serializable-arguments}

The arguments of `Factory` / `PooledFactory` can be of any type. However, **when you place a `Mold` directly in a scene (a Placed Mold), the arguments are entered in the Inspector**, so they must be types Unity can serialize. If you place in a scene a Mold whose arguments are non-serializable types (a C# `record`, an interface, a `class` that can only be built through constructor arguments, and so on), an error appears in the Console (see [§2](#placed-molds)).

So we recommend implementing arguments as follows.

- Make the argument a `struct` / `class` marked `[Serializable]`, holding its values in `public` fields (or `[SerializeField]`).
- For its contents, use types Unity can handle, such as numbers, `string`, `bool`, enums, `Color`, and `Vector3`, and references to `UnityEngine.Object`s such as `Texture2D` and `ScriptableObject`.

```csharp
// Recommended: serializable. Usable both from a Factory and from scene placement (Inspector input)
[Serializable]
public struct BallSpec
{
    public Texture2D Texture;
    public float Bounciness;
}

// Factory only: Unity does not serialize a record, so it cannot be placed in a scene
public sealed record BallSpecRecord(Texture2D Texture, float Bounciness);
```

A Mold that is only ever created with a Factory works with a `record` too, but if you later want to place it in a scene, you will have to remake the argument type.

---

## 2. A `Mold` Placed Directly in a Scene (Placed Molds) {#placed-molds}

For fixed-layout screens and stage foundations, you can place a Prefab directly in the scene without writing a Spawner.

```mermaid
flowchart TB
    Scene["Scene loaded"] --> Root["RootLifetimeScope built automatically"]
    Root --> P1["Placed Mold directly under the scene\n(parent = RootLifetimeScope)"]
    P1 --> P2["Another Mold placed under a placed Mold\n(parent = the nearest parent placed Mold)"]
```

1. **What starts**: at scene start, only placed `Mold`s with `activeInHierarchy == true` start, with their `Transform` as it is.
2. **Entering arguments in the Inspector**: fill in every input slot shown on the `MoldMetadata` in the scene (turn on the check on the left when you intend to pass a value such as `0` or `false`).
3. **Non-serializable arguments cannot be placed**: a `Mold` whose arguments are a C# `record`, an interface, or the like is for Factory use only. If you place one in a scene by mistake, an error appears in the Console after 0.3 seconds of stillness.
4. **No adding components**: do not add a `MonoBehaviour` afterward as an override on the scene side; add it to the original `Mold` Prefab instead.
5. **The difference from nesting inside a Prefab**: nesting another `Mold` inside a Prefab asset is prohibited, but lining up another placed `Mold` as a child of a placed `Mold` in the scene hierarchy is officially supported.

---

## 3. The Editor View Preview with `ViewBinding`

If you implement `IViewBindable` and `ViewBinding.Of(...)`, you can share one definition between the display update at run time and an **Editor preview without playing**.

::: warning Two constraints when implementing
1. Do not read DI fields directly in the `View` getter. Always read them inside the lambda of `source: () => content` (`View` is also referenced during Editor pre-baking to extract the type).
2. Do not use `IViewBindable` and `IViewUpdatable` together on one `MonoBehaviour`. Also, make the type that `source` returns a type Unity's Inspector can serialize.
:::

- **Check in Prefab mode**: open the Prefab, enter values in **View inputs** of the root's `MoldMetadata` Inspector, and turn on the **Preview** toggle (a temporary copy that does not contaminate the original Prefab is shown, and it is cleaned up automatically when you save, play, or compile).
- **Check all placed Molds at once**: **SPELs-DIecast > Preview > Show placed Molds in open scenes** (to clear, use **Hide all previews**). Note: hands-on operation of the Editor view preview in the Inspector and its behavior in the Scene view are still being confirmed, including differences between project environments.

---

## 4. `MoldObjects.Load` and Checking Unregistered Paths

`MoldObjects.Load("Notices/Banner")` synchronously gets the original Prefab asset reference for a logical path from the catalog of the currently loaded scenes (it does not `Instantiate`).

- A string argument alone is not a starting point for reachability collection, so use it for paths reachable through `[Mold]` (when scenes are loaded additively, the catalogs of the scenes are merged).
- If an unregistered-path error appears, open **SPELs-DIecast > Mold catalog** and check whether the path is listed in the target scene's catalog, and check the path in `[Mold("...")]` (no extension, matching case).

---

## 5. Use the root as the scope (`1.4.0+`) {#root-scope}

Turn on **Use root as scope** in the `MoldMetadata` Inspector, and instances made by a `Factory` get the scope on their root GameObject. When it is off (the default), a GameObject for the scope is created and the instance is placed under it. A Mold placed in a scene uses its root as the scope with either setting.

| | Off (default) | On |
|---|---|---|
| Hierarchy created | The scope under the parent Lifetime, the instance under it | Only the instance, under the spawner's display parent |
| Name in the Diagnostics window | The scope type name | The instance name |
| Children of the display parent | No extra object | One `[SPELs-DIecast] Spawn Holder` kept last (sibling indices of instances do not change) |

When it is on, check code that walks up the instance's `Transform`, searches the hierarchy by name, or counts the children of the display parent. **SPELs-DIecast > Use the root as the scope in all Molds** turns it on for every Mold.

## 6. Create Molds from code (`1.4.0+`) {#authoring}

`DIecast.Editor.MoldAuthoring` works only in Edit Mode. It adds components, sets references and bakes in a single save, and saves nothing if a step fails.

```csharp
string path = MoldAuthoring.Create("UI/Popup", typeof(PopupLifetime), root =>
{
    var view = new GameObject("View");
    view.transform.SetParent(root.transform, false);
    var label = view.AddComponent<TextMesh>();
    var popup = root.AddComponent<Popup>();
    MoldAuthoring.SetReference(popup, "label", label);
});
```

| Operation | What it does |
|---|---|
| `Create(moldPath, scopeType, build)` | Creates a Mold and returns its asset path. [`SPELS0120`](/en/errors#spels0120) if a Prefab is already there |
| `Edit(moldPath, edit)` | Changes an existing Mold. [`SPELS0121`](/en/errors#spels0121) if there is none |
| `Plan(moldPath, scopeType, build)` | Saves nothing and returns the changes and the reasons it would stop |
| `SetReference(component, field, target)` | Sets a serialized reference. [`SPELS0122`](/en/errors#spels0122) if the field does not exist or the type does not fit |
| `GenerateScripts(moldPath, options)` | Writes the Lifetime class once, and sets it as the scope type after compiling. [`SPELS0124`](/en/errors#spels0124) if a file or type with the same name exists |
| `RebuildOpenScenes()` | The same as the **Rebuild open scenes** menu (`1.5.0+`) |
| `PrepareBuild(scenePaths)` | Call before passing a scene that is not in Build Settings to `BuildPipeline.BuildPlayer` (`1.5.0+`) |

**Assets > Create > SPELs-DIecast > Mold** in the Project window also creates an empty Mold. The **SPELs-DIecast > Mold catalog** window lists, creates, checks and generates scripts.

## 7. Spawn in tests (`1.4.0+`) {#testing}

`DIecast.Testing` is a small tool to spawn and end Molds from PlayMode tests. To use it, add `DIecast.Testing` to the references of your test asmdef, and add `"testables": ["com.stonekiln.spels-diecast"]` to `Packages/manifest.json` (without it, `DIecast.Testing` is not compiled. It is not included in other builds). Tests in an `Editor` folder of a project without asmdefs can use it without adding references (`1.5.0+`). Using it from game code is a compile error, [`SPELS0127`](/en/errors#spels0127).

```csharp
using var host = new MoldTestHost(builder => builder.RegisterEvent<HitEvent>());
using var hits = new EventRecorder<HitEvent>(host.Resolve<EventPort<HitEvent>>());

SpawnedMold target = host.Spawn(targetPrefab, new TargetOrder(3));
target.Resolve<Target>().Damage(3);

Assert.AreEqual(1, hits.Events.Count);
target.End();
```

`Dispose` destroys the parent and the spawned instances together.

If the Mold spawns other Molds, create the host with `MoldTestHost.WithCatalog(catalog, register)` (`1.5.0+`) and pass the scene's generated catalog (`Catalog_*.asset`) as a `ScriptableObject`.

### Test components without a Mold (`1.5.0+`) {#component-test-host}

`ComponentTestHost` reuses the components of a GameObject built in code as one instance. Pass the arguments to `Begin`, and end the use with `End` (or an EndRequest from a component). Components are called in the same order as when a `PooledFactory` instance is returned and rented again.

```csharp
using var host = new ComponentTestHost(cardObject, builder => builder.RegisterEventHub<CardEventHub>());
host.Begin(firstSkill);
host.End();
host.Begin(secondSkill);
Assert.AreEqual(LifecycleState.Active, host.State);
```

Components with SPELs interfaces are registered automatically; register the others in `register`. Components with Factories are not supported, so use `MoldTestHost` for them.
