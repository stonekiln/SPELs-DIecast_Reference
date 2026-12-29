---
title: Lifetimes & Pooling (Phase-Synchronized Lifecycle and Reuse)
description: The 7-phase synchronized start and when Awake runs in 1.1.0+, EndRequest vs DestroyRequest, pool reuse and the parent-child return contract, and a complete working example.
---

# Lifetimes & Pooling (Phase-Synchronized Lifecycle and Reuse)

`DIecast.Lifetimes` is a set of features that initializes every component in a scope synchronously in a fixed order, and, when an instance is reused from a pool, keeps the `GameObject` and the fixed DI container and swaps only "one period of use (`UsageLifetime`)" and the arguments.

---

## 1. What Happens in One Start of Use (the 7-Phase Synchronization and Where `Awake` Fits)

Unity's standard `Awake` / `OnEnable` / `Start` run separately for each object, so conflicts in initialization order and missed initial events easily occur. SPELs-DIecast moves all target components through each phase side by side, and runs `SetActive(true)` last, once everything is ready.

```mermaid
flowchart TB
    G1["1. Injection phase\nInjection → Injected\n(receive dependencies, arguments, and the period Hub)"]
    G2["2. View and subscription phase\nUpdateView → UpdatedView → Subscribe → Subscribed\n(finish applying the view and registering subscriptions while hidden)"]
    G3["3. Enable display\nSetActive(true)\n(in 1.1.0+, a newly created Mold runs its first Awake here)"]

    G1 --> G2 --> G3
```

| Order | Phase | What runs and how to use it |
|---:|---|---|
| **1** | **`IInjectable.Injection`** | Injects dependent services, `EventPort`s, this use's `[MoldArgument]`, and the period-dedicated `LifecycleEventHub` into every `IInjectable`. |
| **2** | **`resolver.Injected`** | Fires right after `Injection` has finished for every component. Use it to assemble internal state that assumes the other components have been injected. |
| **3** | **`UpdateView` / `ViewBinding`** | Updates UI text and appearance to this use's values while hidden (`IViewUpdatable` or `IViewBindable`). |
| **4** | **`context.UpdatedView`** | Fires right after every View update has finished (`ViewBinding.Of(..., updated: ...)` is here too). Use it for layout recalculation and the like. |
| **5** | **`IUsageSubscriber.Subscribe`** | Registers R3 subscriptions with `.AddTo(context.Lifetime)`. When it finishes, running `SpawnRequest` is allowed. |
| **6** | **`context.Subscribed`** | Fires right after every `IUsageSubscriber` in the scope has finished registering its subscriptions. If you `OnNext` an initial event here, it reaches every registered subscriber without exception (the Map lease of `InputMapRequester` also starts here). |
| **7** | **Enable display (`SetActive(true)`)** | Shows the tracked `GameObject`s and moves to the in-use state. |

### When `Awake` / `OnEnable` Run in `1.1.0+`

From `1.1.0`, a newly created Mold is created inactive, so **the position of `Awake` has changed**.

| Situation | `Awake` | `OnEnable` | Notes |
|---|---|---|---|
| **A newly created Mold (first use)** | **Runs once, in phase 7 (when display is enabled)** | Runs once in phase 7 | It runs after `Injection`, `UpdateView`, and `Subscribe`, so do not put the preparation of dependencies only in `Awake`. |
| **Reused from the pool (second use and later)** | **Not run again** | Runs in phase 7 every time | Write anything you want to initialize every time in `Injection` / `UpdateView` / `Subscribe`. |
| **`Fail` or an exception during the start** | **Not called** (`OnDestroy` is not called either) | Not called | It is `Destroy`ed instead of being returned to the pool, even if it is a pooled one. |

---

## 2. End of Use: `EndRequest` vs `DestroyRequest`

When you finish an instance, do not call `Object.Destroy()` directly. Send a request event to the scope's `LifecycleEventHub`.

| Request event | Sent to | An instance created by `PooledFactory` | An instance created by `Factory` / a scene-placed Mold |
|---|---|---|---|
| **`new EndRequest()`** | `hub.End.OnNext(...)` | Cleans up and **returns to the pool** (destroyed if the number of waiting instances has reached the `maxRetained` limit) | Cleans up and **`Destroy`**s |
| **`new DestroyRequest()`** | `hub.Destroy.OnNext(...)` | **Forced `Destroy`** without returning to the pool | Cleans up and **`Destroy`**s |

### What Happens at the End (a Three-Step Summary)

1. **End the child scopes → dispose the `UsageLifetime`**: end the child scopes it owns first, then release every subscription registered with `.AddTo(context.Lifetime)` in registration order (FIFO), and cancel `context.Lifetime.Token`.
2. **`IReleasable.Release()` (in reverse order) → hide**: call the cleanup of components implementing `IReleasable` in the reverse of registration order, and set `SetActive(false)`.
3. **Complete the old period's Hub → clear the argument references**: close that use period's `LifecycleEventHub` with `OnCompleted()`, reset the argument references, and then move to waiting in the pool (or being destroyed).

::: warning Notes on delayed processing (timers and async) and pool reuse
- For processing that fires late after the return, always cancel it with `context.Lifetime.Token`, or capture the `LifecycleEventHub` from the start of use into a local variable and use that.
- If you read a mutable field (`this.lifecycleHub`) from inside a delayed callback, you may send an `EndRequest` by mistake to the new Hub after the instance is reused again.
:::

---

## 3. What Pooling Saves and the Parent-Child Return Contract

As long as `PooledFactory<TDelegate>` has a waiting instance, **on the second and later uses it does not redo the `GameObject` `Instantiate` or VContainer's `Build()`**. It swaps the arguments and the `UsageLifetime` and re-runs only the start phases (if there is no waiting instance, a new one is created, and `maxRetained` is the upper limit of waiting instances).

### How Children Are Handled When the Parent Instance Is Pooled

| How the child is created | When the parent returns to the pool with `EndRequest` | When the parent is reused next time |
|---|---|---|
| The child is created with **`PooledFactory<...>`** | The child also ends at the start of the parent's end, and **the child is returned to the child-only pool the parent holds** | The child does not come back automatically. The parent calls `Spawn` again (reused from the child pool) |
| The child is created with **`Factory<...>`** | The child also ends at the start of the parent's end, and **the child is `Destroy`ed** | The parent calls `Spawn` again and creates a new one |

Note: if an exception occurs while cleaning up a child at the parent's end, the parent is also `Destroy`ed instead of being returned to the pool, so that no inconsistent state is carried over.

### End all at once and create in advance (`1.4.0+`)

- `pool.EndAll()` ends the use of every instance rented at the time of the call (the instances return to the pool). Instances rented while ending are not included.
- `pool.Prewarm(count)` creates idle instances in advance until rented plus idle reaches `count`. It only builds the containers; `Injection`, `Subscribe`, showing and `Awake` happen on first use. Keep `count` at or below `maxRetained` (otherwise [`SPELS0118`](/en/errors#spels0118)).
- `ActiveCount` (rented) and `IdleCount` (waiting) show the numbers.

---

## 4. One Working Set: A Component Ready for Pool Reuse

This is a complete example of `Assets/DIecastMolds/UI/StatusBadge.prefab` (choose `StatusBadgeLifetime` in `MoldMetadata`, and place `StatusBadgeComponent` and a `Button` as children) and the `StatusBadgeSpawner` that spawns it.

```csharp
// StatusBadgeTypes.cs
using System;
using DIecast.Events;
using VContainer;
using VContainer.Unity;

namespace MyApp.StatusBadges
{
    [Serializable]
    public struct BadgeParameter
    {
        public string Label;
        public int InitialCount;
    }

    public sealed record BadgeCloseClickedEvent : EventObject;

    public sealed class StatusBadgeInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEvent<BadgeCloseClickedEvent>();
        }
    }
}
```

```csharp
// StatusBadgeLifetime.cs
using DIecast.Prefabs;
using DIecast.Scopes;

namespace MyApp.StatusBadges
{
    [MoldArgument(typeof(BadgeParameter))]
    public sealed class StatusBadgeLifetime : LifetimeObject
    {
        protected override void Install(ContainerInstaller installer)
        {
            installer.Install<StatusBadgeInstaller>();
        }

        protected override void Register(ComponentRegister register)
        {
            register.ComponentInChild<StatusBadgeComponent>();
        }
    }
}
```

```csharp
// StatusBadgeComponent.cs
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;
using UnityEngine.UI;

namespace MyApp.StatusBadges
{
    public sealed class StatusBadgeComponent : MonoBehaviour, IInjectable, IViewBindable, IUsageSubscriber, IReleasable
    {
        [SerializeField] Button closeButton;

        BadgeParameter parameter;
        EventPort<BadgeCloseClickedEvent> closeClicked;
        LifecycleEventHub lifecycleHub;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out parameter);
            resolver.Inject(out closeClicked);
            resolver.Inject(out lifecycleHub);
        }

        public ViewBinding View => ViewBinding.Of(
            source: () => parameter,
            update: value =>
            {
                // Apply it to a TMP_Text or any UI
                Debug.Log($"[Badge] {value.Label} ({value.InitialCount})");
            });

        public void Subscribe(SubscriptionContext context)
        {
            // Keep this use's dedicated Hub in a local variable to prevent late callbacks from mixing in
            LifecycleEventHub currentHub = lifecycleHub;

            if (closeButton != null)
            {
                closeButton.onClick.AddListener(OnCloseButtonClicked);
            }

            closeClicked
                .Subscribe(_ => currentHub.End.OnNext(new EndRequest()))
                .AddTo(context.Lifetime);
        }

        public void Release()
        {
            if (closeButton != null)
            {
                closeButton.onClick.RemoveListener(OnCloseButtonClicked);
            }
        }

        void OnCloseButtonClicked()
        {
            closeClicked.OnNext(new BadgeCloseClickedEvent());
        }
    }
}
```

```csharp
// StatusBadgeSpawner.cs (placed in a scene or similar)
using System;
using DIecast.Prefabs;
using UnityEngine;

namespace MyApp.StatusBadges
{
    public sealed class StatusBadgeSpawner : MonoBehaviour, ILifetimeSpawner
    {
        [Mold("UI/StatusBadge")]
        PooledFactory<Action<BadgeParameter>> badgePool;

        public void SpawnConfigure(SpawnerBuilder builder)
        {
            builder.Register().Inject(out badgePool, maxRetained: 16);
        }

        public void Show(string label, int count)
        {
            badgePool.Spawn(new BadgeParameter { Label = label, InitialCount = count });
        }
    }
}
```
