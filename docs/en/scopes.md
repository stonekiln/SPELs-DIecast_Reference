---
title: Scopes & Ownership (Per-Instance DI Scopes and Destruction Responsibility)
description: Defining a scope with DIecast.Scopes (Install / Register), injection through IInjectable, and tracking UI moved to another Canvas with LifetimeOwnership.Track.
---

# Scopes & Ownership (Per-Instance DI Scopes and Destruction Responsibility)

`DIecast.Scopes` covers three things: **per-instance DI registration (`Install` / `Register`), injection into components (`IInjectable`), and tracking the destruction of UI moved to another `Canvas` (`LifetimeOwnership.Track`).**

---

## 1. Defining a Scope Type (You Write Just `Install` and `Register`)

What you define is a scope type class that inherits `LifetimeObject`. Unlike VContainer's standard `LifetimeScope`, **it is not built on its own in `Awake`** (the framework builds it exactly once, after preparing the parent scope, the arguments, and the catalog).

You override only two methods: **`Install`** (registering events and plain C# services) and **`Register`** (registering the `MonoBehaviour`s inside the Prefab).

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

- **`resolver.Inject<T>(out T value)`**: resolves from its own scope (or a parent scope). When a `PooledFactory` instance is lent out again, `Injection` is run again every time with new arguments and a `LifecycleEventHub` dedicated to that period.
- **`resolver.Injected`**: fires right after `IInjectable.Injection` has finished for every component in the same scope.
- **`resolver.Fail(Exception)`**: if you call it when the start conditions cannot be met, it aborts the start of use, destroys the instance (`Destroy`) instead of returning it to the pool even if it is a pooled one, and then throws the exception.

---

## 3. Tracking UI Moved to Another `Canvas` (`LifetimeOwnership.Track`)

To show a tooltip or popup in front of everything, you may detach it from the original instance's `Transform` and `SetParent` it directly under another `Canvas`. Then, when the original instance is hidden or destroyed, only the moved UI is left behind.

`LifetimeOwnership` is registered automatically in every scope. If you pass the moved (or additionally created) `GameObject` to `ownership.Track(target)`, its show/hide and final destruction are synchronized with the instance itself.

```mermaid
flowchart TB
    Host["WidgetLifetime (LifetimeObject)\n+ LifetimeOwnership"]
    Body["Widget body GameObject\n(tracked automatically at creation)"]
    Popup["Popup UI moved to another Canvas\nownership.Track(popupObject)"]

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

        LifetimeOwnership ownership;
        bool tracked;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out ownership);

            // Move and register for tracking only the first time, during the start phase
            if (!tracked && detachedTooltipRoot != null && overlayCanvasTransform != null)
            {
                detachedTooltipRoot.transform.SetParent(overlayCanvasTransform, worldPositionStays: false);
                ownership.Track(detachedTooltipRoot);
                tracked = true;
            }
        }
    }
}
```

### Behavior Contract When You Call `Track(GameObject)`

1. **It is hidden on the spot**: an object whose `activeSelf == true` at the time you call `Track` is immediately set to `SetActive(false)`. So, **if you call it during the start-of-use phase (`Injection` and so on)** as in the example above, it becomes `SetActive(true)` together with the body when the start completes (the phase that enables display). If you call it midway on an instance that is already active, it is not shown again automatically, so control its display from the caller if needed. Duplicate registrations are ignored.
2. **Synchronization on return and reuse**: when an instance is returned with a `PooledFactory`, it is only set to `SetActive(false)` and is not `Destroy`ed, and it is reused as it is on the next use.
3. **`Destroy` at final destruction**: at the end of a non-pooled `Factory` instance, on a `DestroyRequest`, or when the pool is discarded, every tracked `GameObject` is `Object.Destroy`ed automatically.
