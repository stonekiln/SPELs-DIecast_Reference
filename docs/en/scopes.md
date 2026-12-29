---
title: Scopes & Ownership (Per-Instance DI Scopes and Destruction Responsibility)
description: Defining a scope with DIecast.Scopes (Install / Register), injection through IInjectable, and tracking UI moved to another Canvas with IOwnershipTracker.
---

# Scopes & Ownership (Per-Instance DI Scopes and Destruction Responsibility)

`DIecast.Scopes` covers three things: **per-instance DI registration (`Install` / `Register`), injection into components (`IInjectable`), and tracking the destruction of UI moved to another `Canvas` (`IOwnershipTracker`).**

---

## 1. Defining a Scope Type (You Write Just `Install` and `Register`)

What you define is a scope type class that inherits `LifetimeObject`. Unlike VContainer's standard `LifetimeScope`, **it is not built on its own in `Awake`** (the framework builds it exactly once, after preparing the parent scope, the arguments, and the catalog).

You override only two methods: **`Install`** (registering events and plain C# services) and **`Register`** (registering the `MonoBehaviour`s inside the Prefab). Since `1.4.0+`, write either one only when you need it ([automatic registration](#auto-registration)).

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Prefabs;
using DIecast.Scopes;
using UnityEngine;
using VContainer;
using VContainer.Unity;

namespace MyApp.Notifications
{
    public sealed record ToastOption(string Title, float DurationSeconds);
    public record ToastDismissedEvent : EventObject;

    public sealed class ToastInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEvent<ToastDismissedEvent>();
        }
    }

    // 1. The scope type (chosen in the MoldMetadata of Assets/DIecastMolds/UI/Toast.prefab)
    [MoldArgument(typeof(ToastOption))]
    public sealed class ToastLifetime : LifetimeObject
    {
        protected override void Install(ContainerInstaller installer)
        {
            installer.Install<ToastInstaller>();
        }

        protected override void Register(ComponentRegister register)
        {
            register.ComponentInChild<ToastPresenter>();
            register.ComponentInChild<ToastView>();
        }
    }

    // 2. A View component attached to a child of the Prefab (one class per file)
    public sealed class ToastView : MonoBehaviour, IInjectable
    {
        ToastOption option;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out option);
        }

        public string CurrentTitle => option?.Title ?? string.Empty;
    }
}
```

- If a type specified in `Register(ComponentRegister)` does not exist in the Prefab, an `InvalidOperationException` is thrown.
### Automatic component registration (`1.4.0+`) {#auto-registration}

A scope type that does not override `Register` (or that calls `base.Register`) registers, by their own type, the components that have a lifecycle, Factory or Input System interface. VContainer's `[Inject]` is also applied to them. When a parent scope registers the same type, the component of this scope wins.

- When there are two or more components of one type they cannot be told apart, so they are not registered. **Validate Molds** reports it with [`SPELS0119`](/en/errors#spels0119).
- The `MoldMetadata` Inspector and the Mold catalog window show whether registration is automatic or hand-written.

```csharp
public sealed class BadgeLifetime : LifetimeObject { } // components are registered automatically
```

- At scene start, a `RootLifetimeScope` is built automatically from the pre-baked data at the highest-priority timing, and then the `ILifetimeSpawner`s directly under the scene and the placed `Mold`s start in order (parent to child).
- `RootLifetimeScope` does not inject automatically into unrelated regular `MonoBehaviour`s. Also, **do not set SPELs' `RootLifetimeScope` in the `Root Lifetime Scope` field of `VContainerSettings`** (you do not need to remove your own Root used by an existing VContainer project).

---

## 2. Receiving Dependencies and Arguments in a Component (`IInjectable` / `InjectableResolver`)

For a `MonoBehaviour` inside a scope to receive dependent services, `EventPort`s, and creation arguments, implement `IInjectable` (or an interface that extends it, such as `ISubscriberComponent` or `IViewUpdater`).

```csharp
using System;
using DIecast.Lifetimes;
using DIecast.Scopes;
using UnityEngine;

namespace MyApp.Notifications
{
    public sealed class ToastPresenter : MonoBehaviour, IInjectable
    {
        ToastOption option;
        ToastView view;
        LifecycleEventHub lifecycleHub;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out option);
            resolver.Inject(out view);
            resolver.Inject(out lifecycleHub);

            if (string.IsNullOrEmpty(option.Title))
            {
                resolver.Fail(new ArgumentException("Title must not be empty."));
                return;
            }

            resolver.Injected.Subscribe(OnAllComponentsInjected);
        }

        void OnAllComponentsInjected()
        {
            // Called exactly once, right after Injection has finished for every IInjectable component in the scope
        }
    }
}
```

- **`resolver.Inject<T>(out T value)`**: resolves from its own scope (or a parent scope). When a `PooledFactory` instance is reused again, `Injection` is run again every time with new arguments and a `LifecycleEventHub` dedicated to that period.
- **`resolver.Injected`**: fires right after `IInjectable.Injection` has finished for every component in the same scope.
- **`resolver.Fail(Exception)`**: if you call it when the start conditions cannot be met, it aborts the start of use, destroys the instance (`Destroy`) instead of returning it to the pool even if it is a pooled one, and then throws the exception.

---

## 3. Tracking UI Moved to Another `Canvas` (`IOwnershipTracker`, `1.3.0+`) {#ownership}

To show a tooltip or popup in front of everything, you may detach it from the original instance's `Transform` and `SetParent` it directly under another `Canvas`. Then, when the original instance is hidden or destroyed, only the moved UI is left behind.

`IOwnershipTracker` is registered automatically in every scope. If you pass the moved (or additionally created) `GameObject` to `tracker.Track(target)`, the instance takes over its show/hide and final destruction.

```mermaid
flowchart TB
    Host["WidgetLifetime (LifetimeObject)\n+ IOwnershipTracker"]
    Body["Widget body GameObject\n(tracked automatically at creation)"]
    Popup["Popup UI moved to another Canvas\ntracker.Track(popupObject)"]

    Host == "SetActive sync & final Destroy" ==> Body
    Host == "SetActive sync & final Destroy" ==> Popup
```

```csharp
using DIecast.Scopes;
using UnityEngine;

namespace MyApp.Widgets
{
    public sealed class DetachedTooltipAttachment : MonoBehaviour, IInjectable
    {
        [SerializeField] GameObject detachedTooltipRoot;
        [SerializeField] Transform overlayCanvasTransform;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out IOwnershipTracker tracker);
            if (detachedTooltipRoot == null || overlayCanvasTransform == null) return;

            detachedTooltipRoot.transform.SetParent(overlayCanvasTransform, worldPositionStays: false);
            // Tracking again with the same settings does nothing, so calling this on every reuse is fine
            tracker.Track(detachedTooltipRoot);
        }
    }
}
```

### Lifetime and Visibility

Both settings of `Track(target, lifetime, visibility)` can be omitted. The defaults are `OwnedLifetime.Scope` and `OwnedVisibility.Follow`.

| `OwnedLifetime` | When the target is destroyed |
|---|---|
| `Scope` (default) | When the instance (scope) is destroyed. It survives a return to the pool |
| `Usage` | When the current use ends (including a return to the pool). Can only be specified during a use ([`SPELS0109`](/en/errors#spels0109)) |

| `OwnedVisibility` | When the instance's visibility changes |
|---|---|
| `Follow` (default) | Active when shown, inactive when hidden |
| `Restore` | Inactive when hidden; when shown, back to the state it had when tracked (such as a popup that starts closed) |
| `Manual` | Visibility is not touched. Only destruction is delegated |

- If the instance is already visible, the target is matched to the current visibility right away.
- Tracking the same target again with different settings throws ([`SPELS0110`](/en/errors#spels0110)). Call `Untrack` first.
- `Untrack(target)` only releases the target; it neither destroys it nor changes its visibility. It returns `false` if the target was not tracked.
- At the end of a non-pooled `Factory` instance, on a `DestroyRequest`, or when the pool is discarded, every tracked target is `Object.Destroy`ed.

### Moving from the Old `LifetimeOwnership`

`LifetimeOwnership` and `LifetimeObject.ChildObjects` are deprecated in `1.3.0` (they stop being public in `2.0.0`). `resolver.Inject(out LifetimeOwnership ownership)` keeps working during `1.x`, and `ownership.Track(target)` still **deactivates the target on the spot** and waits for the next show. `IOwnershipTracker.Track(target)` matches the current visibility instead, so check this difference when you move code that tracks while the instance is visible.
