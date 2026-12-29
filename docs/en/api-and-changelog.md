---
title: Public API & Migration (Public API List, Profiler Markers, and Migration Guide)
description: The public API list of SPELs-DIecast 1.2+, Profiler markers (1.0.1+), SemVer, and per-version changes and things to check since 1.0.0.
---

# Public API & Migration (Public API, Measurement, and Migration)

This page collects the **public API list (`1.2+`)** that users handle directly in code, the **Profiler markers (`1.0.1+`)**, and **the key points of the versions since `1.0.0` where you need to check behavior**. For the full change history, see [CHANGELOG.md](https://github.com/stonekiln/SPELs-DIecast/blob/main/Packages/com.stonekiln.spels-diecast/CHANGELOG.md) in the main repository. Information on versions before the stable release (`1.0.0`) is collected in [Legacy (Before 1.0.0)](/en/legacy).

---

## 1. Public API List (`using DIecast.<feature group>;`)

### 1.1 `DIecast.Scopes`

| Public type | Declaration and inheritance | Main public / `protected` members |
|---|---|---|
| `LifetimeObject` | `public abstract class : LifetimeScope` | `IReadOnlyList<GameObject> ChildObjects { get; }` (deprecated in `1.3.0`)<br>`protected virtual void Install(ContainerInstaller installer)` (optional since `1.4.0+`)<br>`protected virtual void Register(ComponentRegister register)` (optional since `1.4.0+`; without it, [automatic registration](/en/scopes#auto-registration)) |
| `ContainerInstaller` | `public class` | `void Install<T>() where T : IInstaller, new()` |
| `ComponentRegister` | `public class` | `RegistrationBuilder ComponentInChild<T>() where T : MonoBehaviour` |
| `IInjectable` | `public interface` | `void Injection(InjectableResolver resolver)` |
| `InjectableResolver` | `public class` | `LifecycleCompletion Injected { get; }`<br>`void Inject<T>(out T value)`<br>`void Inject<T1, T2>(out T1, out T2)` (`1.2.0+`, up to four)<br>`T GetComponent<T>()`<br>`void Fail(Exception exception)` |
| `LifetimeOwnership` (deprecated in `1.3.0`) | `public sealed class : IDisposable` | `IReadOnlyList<GameObject> Objects { get; }`<br>`void Track(GameObject ownedObject)`<br>`void Dispose()` |
| `IOwnershipTracker` (`1.3.0+`) | `public interface` | `void Track(GameObject target, OwnedLifetime lifetime = OwnedLifetime.Scope, OwnedVisibility visibility = OwnedVisibility.Follow)`<br>`bool Untrack(GameObject target)` |
| `OwnedLifetime` (`1.3.0+`) | `public enum` | `Scope`, `Usage` |
| `OwnedVisibility` (`1.3.0+`) | `public enum` | `Follow`, `Restore`, `Manual` |

### 1.2 `DIecast.Prefabs`

| Public type | Declaration and inheritance | Main public members |
|---|---|---|
| `MoldAttribute` | `[AttributeUsage(Field)] public sealed class : Attribute` | `MoldAttribute(string path)` / `string Path { get; }` |
| `MoldArgumentAttribute` | `[AttributeUsage(Class, AllowMultiple = true)] public sealed class : Attribute` | `MoldArgumentAttribute(Type type)` / `Type Type { get; }` |
| `ILifetimeSpawner` | `public interface` | `void SpawnConfigure(SpawnerBuilder builder)` |
| `SpawnerBuilder` | `public sealed class` | `SpawnerInjector Register()` (`Register(GameObject)` is for migration) |
| `Factory<TDelegate>` | `public sealed class : IMoldFactory where TDelegate : Delegate` | `TDelegate Spawn { get; }` (non-pooled creation) |
| `PooledFactory<TDelegate>` | `public sealed class : IMoldFactory where TDelegate : Delegate` | `TDelegate Spawn { get; }` (pooled reuse creation)<br>`int ActiveCount { get; }` / `int IdleCount { get; }` / `void EndAll()` / `void Prewarm(int count)` (`1.4.0+`) |
| `MoldObjects` | `public static class` | `static GameObject Load(string path)` |

#### How to Call `builder.Register().Inject(...)`

```csharp
// Non-pooled Factory<TDelegate>
builder.Register().Inject(out dialogFactory);
builder.Register().Inject(out secondDialogFactory, nameof(secondDialogFactory));

// Pooled reuse PooledFactory<TDelegate> (maxRetained defaults to 64, must be 1 or more)
builder.Register().Inject(out bannerPool, maxRetained: 32);
builder.Register().Inject(out warnBannerPool, nameof(warnBannerPool), maxRetained: 8);
```

### 1.3 `DIecast.Events` (Core Communication)

| Public type | Declaration and inheritance | Main public members |
|---|---|---|
| `EventObject` | `public abstract record` | The base `record` of every event |
| `RequestEvent` / `ResponseEvent` | `public abstract record : EventObject` | The base `record`s for the request / response of `EventExchanger` |
| `EventPort<T>` | `public class : Subject<T> where T : EventObject` | All members of R3's `Subject<T>` (`OnNext`, `Subscribe`, and so on) |
| `EventExchanger<TReq, TRes>` | `[EventHub] public class` | `EventPort<TReq> Request { get; private set; }`<br>`EventPort<TRes> Response { get; private set; }`<br>`EventExchangerObservable<TReq, TRes> AsObservable()` |
| `EventExchangerObservable<TReq, TRes>` | `public class` | `IDisposable Subscribe(Func<TReq, TRes> func)` |
| `EventHubAttribute` | `[AttributeUsage(Class, Inherited = false)] public sealed class : Attribute` | `EventHubAttribute(Lifetime lifetime = Lifetime.Singleton)` |
| `BuilderExtensions` | `public static class` | `RegisterEvent<TEvent>(this IContainerBuilder, Lifetime = Singleton)`<br>`RegisterEventHub<THub>(this IContainerBuilder)` |
| `EventBusExtensions` | `public static class` | `Switch<TReq, TRes>(this Observable<TReq>, Subject<TRes>)` |

### 1.4 `DIecast.Events` (Optional Input System Integration, Experimental)

| Assembly | Public type | Main public members |
|---|---|---|
| `DIecast.Runtime.InputSystem` | `InputPhase` | `enum { Started, Performed, Canceled }` |
| `DIecast.Runtime.InputSystem` | `IInputPressFilter` | `bool Blocks(InputAction action, InputAction.CallbackContext context)` |
| `DIecast.Runtime.InputSystem` | `InputActionBridge` | `static IDisposable Publish<TEvent>(leases, action, port, create)` |
| `DIecast.Runtime.InputSystem` | `InputMapLeases` | `Find(string)`, `IsActive(string)`, `Acquire(string)`, `AcquireExclusive(string)`, `AddFilter(IInputPressFilter)`, `Subscribe(...)`, `Priority` |
| `DIecast.Runtime.InputSystem` | `InputMapPriority` | `IReadOnlyList<string> Maps`, `InputActionAsset Reference`, `RankOf(string)`, `Create(params string[])` |
| `DIecast.Runtime.InputSystem` | `InputSystemHost` / `InputSystemInstaller` / `InputSystemLifetime` / `InputMapRequester` | `InputSystemHost.Leases`, the base scope type, and the component that requests Map leases |
| `DIecast.Runtime.InputSystem.UI` | `InputUiGate` / `UiPressFilter` | The gate that blocks pointer presses from going through uGUI |

### 1.5 `DIecast.Lifetimes`

| Public type | Declaration and inheritance | Main public members |
|---|---|---|
| `UsageLifetime` | `public sealed class : IDisposable` | `CancellationToken Token { get; }` / `bool IsDisposed { get; }` / `Dispose()` (calling it directly is deprecated in `1.5.0`) |
| `UsageLifetimeExtensions` | `public static class` | `static T AddTo<T>(this T resource, UsageLifetime lifetime) where T : IDisposable` |
| `IViewUpdatable` / `IViewBindable` | `public interface` | `UpdateView(ViewContext)` / `ViewBinding View { get; }` (mutually exclusive on the same component) |
| `ViewBinding` | `public abstract class` | `ViewBinding.Of<T1..T3>(source..., update, updated = null)` |
| `IUsageSubscriber` / `IReleasable` | `public interface` | `Subscribe(SubscriptionContext)` / `Release()` |
| `IViewUpdater` / `ISubscriberComponent` / `ISubscribingViewUpdater` | `public interface` | Composite interfaces with `IInjectable` |
| `ViewContext` / `SubscriptionContext` | `public sealed class` | `UpdatedView`, `Lifetime`, `Subscribed`, `Fail(Exception)` |
| `EndRequest` / `DestroyRequest` / `SpawnRequest` | `public record : RequestEvent` | Normal end, forced destroy, and a request to create a child |
| `LifecycleEventHub` | `[EventHub] public record` | `End`, `Destroy`, `Spawn` |
| `LifetimeStatistics` (`1.2.0+`) | `public static class` | `bool IsAvailable`, `LifetimeCounters Counters`, `Capture(List<ScopeSnapshot>, List<PoolSnapshot>)`. Counts only in the Editor and Development Builds `string Describe()` / `string DescribeJson()` (`1.4.0+`). |
| `LifetimePool` / `LifetimePoolStorage<T>` (deprecated in `1.4.0`) | `public` | Removed from the public API in `2.0.0`. Use `ActiveCount` and `IdleCount` on `PooledFactory` for counts, and `UnityEngine.Pool.ObjectPool<T>` for pools of things that are not Molds |

### 1.6 Editor API for Custom Builds (`DIecast.Editor`)

- `MoldAuthoring.RebuildOpenScenes()` / `MoldAuthoring.PrepareBuild(scenePaths)` (`1.5.0+`): the pre-baking entry points to call from CI or right before a custom `BuildPipeline.BuildPlayer`. `MoldBaker.RebuildOpenScenes` / `PrepareBuild`, which do the same, are deprecated in `1.5.0`.
- `MoldBatch.Rebuild()` / `Validate()` / `Export()` (`1.2.0+`): entry points for `-executeMethod`. Exit codes are 0 (success), 2 (check found errors) and 3 (exception). See [headless runs](/en/diagnostics#headless)
- `MoldSettings` (generated folder added in `1.2.0+`): `PrefabRoot`, `GeneratedRoot`, `DefaultGeneratedRoot`, `SavePrefabRoot(string)`, `SaveGeneratedRoot(string)`. `MoldBaker.GeneratedRoot` changed from a constant to a property
- `MoldAuthoring` (`1.4.0+`): `Create`, `Edit`, `Plan`, `SetReference`, `GenerateScripts`, `ApplyPendingScripts`. [Create Molds from code](/en/prefabs-and-molds#authoring)

### 1.7 For tests (`DIecast.Testing`, `1.4.0+`)

- `MoldTestHost` / `SpawnedMold` / `EventRecorder<T>`: spawn and end Molds from PlayMode tests. Add `DIecast.Testing` to the references of your test asmdef, and list this package in `testables` in `manifest.json`. [Spawn in tests](/en/prefabs-and-molds#testing)
- `MoldTestHost.WithCatalog(catalog, register)` (`1.5.0+`): for Molds that spawn other Molds.
- `ComponentTestHost` (`1.5.0+`): reuse and test components built in code, without a Mold.
- Since `1.5.0`, tests in an `Editor` folder of a project without asmdefs can use them too. Using them from game code is a compile error, [`SPELS0127`](/en/errors#spels0127).

### 1.8 Removed from the public API in `2.0.0` (deprecated in `1.5.0`) {#deprecated-150}

Once `1.5.0` builds with no warnings, you can move to `2.0.0` as is.

| Deprecated type or member | Replacement |
|---|---|
| `LifetimeArguments`, `LifecycleRunner`, `LifecycleParticipants` | Spawn with `Factory` or `PooledFactory`. In tests, use `ComponentTestHost` |
| Calling `UsageLifetime.Dispose()` directly | End a use with `LifecycleEventHub.End`. End a `UsageLifetime` you created yourself with `using` |
| `MoldBaker` | `MoldAuthoring.RebuildOpenScenes` and `PrepareBuild`, `MoldBatch`, `MoldSettings.PrefabRoot` and `GeneratedRoot` |
| `MoldBuildGuard` | None (it runs automatically on every build) |
| `PrefabCatalog`, `MoldEntry`, `MoldDependency` | `MoldObjects.Load`, or `index.json` of the AI output. In tests, `MoldTestHost.WithCatalog` |
| The `MoldTestHost` constructor that takes a `catalog` | `MoldTestHost.WithCatalog` |
| `FactoryBinding`, `MoldMetadata.Bindings`, `EventHubMetadata` | Internal data. Use `index.json` of the AI output |
| `MoldMetadata.EditorBake` | `MoldAuthoring` |
| `MoldSceneBootstrap` | None (pre-baking adds it to the scene) |
| Constructors of `SpawnerBuilder`, `ComponentRegister`, `ContainerInstaller` | Use the instances that `SpawnConfigure`, `Register` and `Install` receive |

---

## 2. List of Profiler Markers (`1.0.1+`)

They are recorded as `ProfilerCategory.Scripts` only in the Editor and in Development builds (no overhead in Release builds).

| Marker name | Section measured |
|---|---|
| `SPELs-DIecast.Spawn` | The whole Factory `Spawn` call (for a new one, creation, construction, and start of use; for a reused one, start of use) |
| `SPELs-DIecast.CreateScope` | From creating the scope's GameObject to `Build` (inside `Spawn`) |
| `SPELs-DIecast.Build` | Building VContainer's container (inside `CreateScope` and the scene start) |
| `SPELs-DIecast.BeginUse` | The start of use (from `Injection` to enabling display) |
| `SPELs-DIecast.Injection` / `UpdateView` / `Subscribe` / `Show` (`1.2.0+`) | Each step inside `BeginUse`. A step without target components is not recorded |
| `SPELs-DIecast.End` | The cleanup at the end of use, and the return to the pool or destruction |
| `SPELs-DIecast.SceneStart` | Building the Root at scene start and starting the placed Molds |

::: tip A note for measuring
If VContainer's `EnableDiagnostics` is on, a stack trace is captured on every registration and resolution (it can be on in a Player build too). When you measure the processing time of SPELs-DIecast, **check with `EnableDiagnostics` both on and off**.

Turn `EnableDiagnostics` off for builds you ship. In `1.1.4+`, building a Player that is not a Development Build with it on produces a warning ([`SPELS0098`](/en/errors#spels0098)). Your settings are not changed and the build continues.
:::

---

## 3. Versioning Policy and Changes by Version

From `1.0.0` on, we follow **SemVer** (a major version for a change that breaks compatibility, a minor version for added features, and a patch version for fixes and tweaks).

### 3.1 What to Check or Change by Version

| Version | What to check or migrate | Storage format / regeneration |
|---|---|---|
| **`1.5.0`** | **Types and members that stop being public in `2.0.0` are now deprecated** ([list](#deprecated-150)). Added as replacements: `ComponentTestHost`, `MoldTestHost.WithCatalog`, and `MoldAuthoring.RebuildOpenScenes` / `PrepareBuild`. Using `DIecast.Testing` from game code is now a compile error, [`SPELS0127`](/en/errors#spels0127). | `6` (no regeneration) |
| **`1.4.0`** | **Regeneration required.** Open the target scenes, run **SPELs-DIecast > Rebuild open scenes**, and commit the scenes and the changed prefabs. **Behavior change**: a scope type that does not override `Register` now [registers its components automatically](/en/scopes#auto-registration). Instances made by a `Factory` end when the spawner's display parent is destroyed. Adds [using a Mold's root as the scope](/en/prefabs-and-molds#root-scope), [creating Molds from code](/en/prefabs-and-molds#authoring), `ActiveCount`, `IdleCount`, `EndAll` and `Prewarm` on `PooledFactory`, and [test helpers](/en/prefabs-and-molds#testing). **`LifetimePool` and `LifetimePoolStorage<T>` are deprecated.** | **`6` (regeneration required)** |
| **`1.3.0`** | Adds `IOwnershipTracker` for targets whose Transform parent has moved ([usage](/en/scopes#ownership)). **`LifetimeOwnership` and `ChildObjects` are deprecated.** `UsageLifetime.Token` and the per-use `LifecycleEventHub` are now created when first used, which reduces allocations per reuse. Input Map leases skip rebuilding when the set of active Maps does not change. Order and notification contracts are unchanged. | `5` (no regeneration) |
| **`1.2.0`** | Adds Mold checking (**Validate Molds**, headless `MoldBatch`), a configurable generated folder (`generatedRoot`), runtime statistics, optional AI output and bundled documents. **`MoldBaker.GeneratedRoot` changed from a constant to a property.** If you used it where a constant is required (such as an attribute argument), use `MoldSettings.DefaultGeneratedRoot`. | `5` (no regeneration) |
| **`1.1.4`** | The **VContainer dependency is now `1.19.0`** (if your `manifest.json` references `jp.hadashikick.vcontainer` directly, set it to `1.19.0`). The internals of the `Factory` call and of the completion notifications at the start of use were rebuilt to use fewer call levels (this matters mainly while `EnableDiagnostics` is on). A Player build that is not a Development Build now warns ([`SPELS0098`](/en/errors#spels0098)) if diagnostics are on. Fixed empty Catalogs being left behind on every Play Mode test run. No public API changes. | `5` (no regeneration) |
| **`1.1.3`** | **`1.1.2` does not compile in a project that has the Input System (`com.unity.inputsystem`)** (`CS0122: 'SpelsMessage' is inaccessible`), so update to `1.1.3`. It only fixes a missing `InternalsVisibleTo`, with no public API or behavior change. No effect on projects that do not use the Input System. | `5` (no regeneration needed) |
| **`1.1.2`** | Exception and Console messages and the Editor's guidance are now **in English**, with an ID in the form `SPELS0007` and the URL of an explanation page ([Error Reference](/en/errors)). If you have tests or log monitoring that match on a message with `Contains`, change them to look for the ID. No public API or behavior change. | `5` (no regeneration needed) |
| **`1.1.1`** | Security and robustness fixes (escaping of Input generated output, protection of handwritten files, wrapping `IReadOnlyList` as read-only, and so on). No behavior or API change. | `5` (no regeneration needed) |
| **`1.1.0`** | **Behavior change**: a newly created Mold is now created inactive, and the first `Awake` / `OnEnable` runs only once in phase 7 (when shown, after injection, UpdateView, and subscription). Review any code that assumes `Awake` runs before injection. | `5` (no regeneration needed) |
| **`1.0.1` to `1.0.4`** | Added Profiler markers (`1.0.1`), reduced temporary memory allocation at the start and end of use (`1.0.2` to `1.0.3`), and shortened the Editor's pre-baking and diagnostics wait time (`1.0.4`). No behavior or API change. | `5` (no regeneration needed) |
| **`1.0.0`** | Stable release and support for the standard OpenUPM installation (keeps the implementation and storage format of `0.6.1`). | `5` (no regeneration needed) |
