---
title: Getting Started (Installation and a Minimal Sample)
description: Installing from OpenUPM into Unity 6 (6000.3+) (1.3+), the Git URL alternative, what to check right after installing, and how to run the Basic sample.
---

# Getting Started (Installation and a Minimal Sample)

If DI and events are new to you, read **[Introduction (Background and Design Idea)](/en/introduction)** first. It makes this page easier to follow.

This page explains how to install `SPELs-DIecast` (`1.3+`) into a **Unity 6 (`6000.3` or later)** project, run the minimal sample (`Samples~/Basic`), and see the output in the Console.

---

## 1. Installation (OpenUPM Is the Standard)

Installing the `SPELs-DIecast` package from **OpenUPM** is the standard way. The dependencies `VContainer 1.19.0` and `R3 1.3.1` are installed automatically from the same registry.

### 1.1 Installing from the Unity Editor UI

1. Open **Edit > Project Settings > Package Manager**, press **+** under **Scoped Registries**, enter the following values, and press **Save** (or **Apply**).

   | Field | Value |
   |---|---|
   | Name | `OpenUPM` |
   | URL | `https://package.openupm.com` |
   | Scope(s) | `com.stonekiln` / `org.nuget` / `jp.hadashikick.vcontainer` / `com.cysharp` (add the four one at a time) |

2. Open **Window > Package Manager** and switch the drop-down at the top left to **Packages: My Registries**.
3. Select **SPELs-DIecast** in the list, check the version (`1.3.0`), and press **Install**. VContainer and R3 are installed together automatically.
4. When installation finishes, `SPELs-DIecast` and its dependencies `VContainer` and `R3` are listed under **In Project** in the Package Manager. If there are no compile errors, you are done.

<details>
<summary>Checking or editing manifest.json directly</summary>

Doing the steps in the UI writes the following to the project's `Packages/manifest.json`. You can use it to **check that the installation worked**. You can also add this content directly, keeping the existing `dependencies`, without using the UI; the result is the same.

```json
{
  "dependencies": {
    "com.stonekiln.spels-diecast": "1.3.0"
  },
  "scopedRegistries": [
    {
      "name": "OpenUPM",
      "url": "https://package.openupm.com",
      "scopes": [
        "com.stonekiln",
        "org.nuget",
        "jp.hadashikick.vcontainer",
        "com.cysharp"
      ]
    }
  ]
}
```

- If even one of the four `scopes` is missing, the dependency packages cannot be found and the installation fails.
- To update, either change the version number (`1.3.0`) under `dependencies` to the new version, or use **Update** in the Package Manager.

</details>

### 1.2 Installing from a Git URL (for environments that cannot use OpenUPM)

In an environment that cannot reach OpenUPM, install from a Git URL. **You still need to register the Scoped Registries (`org.nuget` / `jp.hadashikick.vcontainer` / `com.cysharp`) in this case** (they are used to fetch the dependency packages).

1. On the same screen as step 1 of 1.1 above, register the Scoped Registries (`com.stonekiln` is not needed).
2. In **Window > Package Manager**, press **+** at the top left > **Install package from git URL**, paste the following URL, and press **Install**.

```text
https://github.com/stonekiln/SPELs-DIecast.git?path=/Packages/com.stonekiln.spels-diecast#1.3.0
```

- The trailing `#1.3.0` specifies the tag (version). We recommend **pinning the tag**. Even if you specify `#main`, Unity pins the commit hash in `Packages/packages-lock.json`, so it does not follow `main` automatically.
- To write it into `manifest.json` directly, add `"com.stonekiln.spels-diecast": "<the URL above>"` to `dependencies`.

### 1.3 Requirements and Dependency Details

| Item | Version / package ID | Notes |
|---|---|---|
| Unity | `6000.3` or later (Unity 6) | Minimum supported version |
| VContainer | `jp.hadashikick.vcontainer`: `1.19.0` | Installed automatically via OpenUPM |
| R3 (Core) | `org.nuget.r3`: `1.3.1` | Installed automatically via OpenUPM |
| Unity UI Module | `com.unity.modules.ui`: `1.0.0` | Built into Unity |

Packages to add only when you need them:

- **`R3.Unity` (`com.cysharp.r3`)**: the `SPELs-DIecast` package uses only `org.nuget.r3` and does not depend on `com.cysharp.r3`. If your own code uses things such as `Observable.EveryUpdate()` or a frame-based `Observable.Interval`, add it separately.
- **Input System (`com.unity.inputsystem >= 1.0.0`)**: the Input System integration (experimental) is enabled only when this is installed.

---

## 2. Three Things to Check Right After Installing (to Avoid Getting Stuck)

1. **Turn on `Reload Scene` in Enter Play Mode Settings**
   - If you use **Edit > Project Settings > Editor > Enter Play Mode Settings**, **check `Reload Scene`** (if it is off, the guard stops Play before it starts). Whether `Reload Domain` is on or off is up to you.
2. **Do not set SPELs' `RootLifetimeScope` in `VContainerSettings`**
   - If you have a `VContainerSettings` asset, do not set the **`RootLifetimeScope` of SPELs-DIecast** in its `Root Lifetime Scope` field (SPELs builds it automatically at each scene start, and the validation reports an error). Note that you do not need to remove your own Root Lifetime Scope used in an existing VContainer project.
3. **If you get a duplicate-definition error for `IsExternalInit`**
   - SPELs-DIecast bundles `System.Runtime.CompilerServices.IsExternalInit` for `record` types. If your project or another package has a `public` definition of the same name and you get a conflict error such as `CS0433`, remove the duplicate definition on the project side.

### Folder Layout and Git Management

| Item | Path | Changeable | Git management |
|---|---|---|---|
| **Mold folder** | Default: `Assets/DIecastMolds` | **Yes** (**Edit > Project Settings > SPELs-DIecast**) | Commit it (when you change it, also commit `ProjectSettings/SPELs-DIecast.json`) |
| **Pre-baked catalog** | Default: `Assets/SPELs-DIecast/Generated` | **Yes** (`1.2.0+`, `generatedRoot`) | **Always commit it** (scenes reference it) |

::: tip A note on `.gitignore`
If your project excludes everything directly under `Assets`, such as with `Assets/*`, add `!/Assets/SPELs-DIecast/` and `!/Assets/DIecastMolds/` as exceptions (adjust them if you changed the folders).
:::

---

## 3. Running the Minimal Sample (`Samples~/Basic`)

### Recommended Folder Layout: Keep the List of Dependencies in One Place

In SPELs-DIecast, we recommend making **one folder where you can see at a glance which events and services each scope has**, and putting the scope types, events, and Installers there. Here we call this folder `DependencyConfig` (the name is up to you).

```text
Assets/
├─ DIecastMolds/                    Mold Prefabs (the Mold folder; the default location)
│   └─ Samples/
│       └─ Hello.prefab
└─ Scripts/
    ├─ DependencyConfig/            The list of dependencies (one folder per scope)
    │   └─ Hello/                   The Hello scope
    │       ├─ HelloLifetime.cs     The scope type (a LifetimeObject subclass set on the Mold)
    │       └─ Event/
    │           └─ HelloEvents.cs   The event records and the Installer that registers them
    └─ Game/                        Game components (MonoBehaviour)
        ├─ HelloGreeter.cs          A component inside the scope
        └─ HelloSpawner.cs          A Spawner that creates the Mold
```

- **`DependencyConfig/<scope name>/`**: the "list of dependencies" for that scope. Opening the scope type shows what is registered, and looking in `Event/` shows which events flow in that scope.
- **`Game/`**: the components that send and subscribe to events. You can find which events are available by looking at `DependencyConfig`.
- When you have more kinds of scopes, add a folder per scope, such as `DependencyConfig/Enemy/` and `DependencyConfig/Hud/`.

The rest of this page follows this layout.

### Steps

1. In the **Package Manager**, run **SPELs-DIecast > Samples > Basic > Import**. Four scripts are imported.
2. To match the layout above, move `HelloEvents.cs` and `HelloLifetime.cs` under `DependencyConfig/Hello/` (dragging them in Unity's Project window moves the `.meta` files too).
3. Create `Assets/DIecastMolds/Samples/Hello.prefab`. On the `MoldMetadata` on the root, choose `HelloLifetime` as the **Scope type**, and attach `HelloGreeter` to an empty child `GameObject`.
4. Attach `HelloSpawner` to any object in the scene.
5. Run **SPELs-DIecast > Rebuild open scenes** and save the scene (it also runs automatically when Play starts).
6. Start Play mode. If `Hello, SPELs-DIecast` appears in the Console, you are done.

Below are the contents and roles of the four files.

### ① Events and the Installer (`DependencyConfig/Hello/Event/HelloEvents.cs`)

Every event is defined as an immutable `record` that inherits `EventObject`. `IContainerBuilder.RegisterEvent<TEvent>()` registers the event's channel (`EventPort<T>`) in the scope.

```csharp
using DIecast.Events;
using VContainer;
using VContainer.Unity;

namespace DIecast.Samples.Basic
{
    /// <summary>An event that announces a greeting. Every event is a record that inherits EventObject.</summary>
    public record GreetEvent(string Message) : EventObject;

    /// <summary>Registers the events used in the Hello scope with DI.</summary>
    public class HelloEventInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEvent<GreetEvent>();
        }
    }
}
```

### ② The Scope Type (`DependencyConfig/Hello/HelloLifetime.cs`)

Inherit `LifetimeObject` to define the instance's scope. Declare the type of argument received from outside at creation with `[MoldArgument(typeof(T))]`. `Install` registers Installers, and `Register` registers the components inside the scope. **Opening this file shows you everything the scope contains.**

```csharp
using DIecast.Prefabs;
using DIecast.Scopes;

namespace DIecast.Samples.Basic
{
    [MoldArgument(typeof(Greeting))]
    public class HelloLifetime : LifetimeObject
    {
        protected override void Install(ContainerInstaller installer)
        {
            installer.Install<HelloEventInstaller>();
        }

        protected override void Register(ComponentRegister register)
        {
            register.ComponentInChild<HelloGreeter>();
        }
    }
}
```

### ③ A Component Inside the Scope: Injection and Event Subscription (`Game/HelloGreeter.cs`)

A `MonoBehaviour` inside the scope implements `ISubscriberComponent`. It receives its dependencies and the creation argument in `Injection`, and registers its event subscriptions to `context.Lifetime` in `Subscribe`.

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;

namespace DIecast.Samples.Basic
{
    public sealed record Greeting(string Name);

    public class HelloGreeter : MonoBehaviour, ISubscriberComponent
    {
        EventPort<GreetEvent> greetEvents;
        Greeting greeting;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out greetEvents);
            resolver.Inject(out greeting);
        }

        public void Subscribe(SubscriptionContext context)
        {
            // Register the subscription with AddTo(context.Lifetime). It is released automatically when the instance ends
            greetEvents.Subscribe(greet => Debug.Log(greet.Message)).AddTo(context.Lifetime);

            // Send the first event after every component has finished subscribing
            context.Subscribed.Subscribe(() => greetEvents.OnNext(new GreetEvent("Hello, " + greeting.Name)));
        }
    }
}
```

::: warning Do not send `OnNext` inside `Subscribe`
The `Subscribe` method is called while the components in the scope are being called one after another. If you send `OnNext` here, **components that have not yet registered their subscriptions do not receive the event** (the result depends on the order in which components are called). Send the first event in one of the following ways.

- **`context.Subscribed.Subscribe(...)` (recommended)**: called right after every component has finished registering its subscriptions. This is the form in the code above. It is called on each use of an instance reused from the pool.
- **`OnEnable`**: called when the instance is shown. It is called on every use.
- **`Start`**: called only once, at the first time it is shown. It is not called on the second and later uses of an instance reused from the pool.

Note: the `HelloGreeter.cs` in the sample bundled up to `1.3.0` sends `OnNext` inside `Subscribe` for simplicity. It works with a single component, but please rewrite it into this recommended form.
:::

### ④ The Spawner and Creation with `Factory` (`Game/HelloSpawner.cs`)

Implement `ILifetimeSpawner` on the creating `MonoBehaviour`, and register a `Factory<TDelegate>` marked with `[Mold("logical path")]` in `SpawnConfigure` (use `PooledFactory<TDelegate>` if you want to pool and reuse).

```csharp
using System;
using DIecast.Prefabs;
using UnityEngine;

namespace DIecast.Samples.Basic
{
    public class HelloSpawner : MonoBehaviour, ILifetimeSpawner
    {
        // The logical path is the relative path, without extension, from the Mold folder (default: Assets/DIecastMolds)
        [Mold("Samples/Hello")]
        Factory<Action<Greeting>> hello;

        public void SpawnConfigure(SpawnerBuilder builder)
        {
            builder.Register().Inject(out hello);
        }

        void Start()
        {
            hello.Spawn(new Greeting("SPELs-DIecast"));
        }
    }
}
```

### About the `MoldMetadata` on the Prefab Root

`MoldMetadata` is attached to the root of `Hello.prefab` automatically when the Prefab is imported (or when you run **Rebuild open scenes**). Choose `HelloLifetime` in the **Scope type** drop-down and save.

---

## Next Steps

- **Understand how to choose between a `Mold` and a regular Prefab, and the lifetime of subscriptions** → **[Core Concepts](/en/concepts)**
- **See the detailed specification of scope construction and `Factory` / `PooledFactory`** → **[Scopes & Ownership](/en/scopes)** / **[Prefabs, Molds & Preview](/en/prefabs-and-molds)**
