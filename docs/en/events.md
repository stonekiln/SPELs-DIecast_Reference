---
title: Events & EventHub (Typed Event Communication and Hub Validation)
description: How to choose between EventPort<T> (one-way) and EventExchanger<TReq, TRes> (request-response), bulk registration with [EventHub] and its validation conditions, and a note on IsExternalInit.
---

# Events & EventHub (Typed Event Communication and Hub Validation)

`DIecast.Events` provides typed event communication that is independent for each instance scope.

| Pattern | Type to use | Good for |
|---|---|---|
| **One-way notification** | `EventPort<T>` (`T : EventObject`) | Fire-and-forget notifications such as state changes, button presses, and end requests |
| **Request-response** | `EventExchanger<TReq, TRes>` | When you want to receive a result for a request, such as a stock check or a calculation request |
| **Grouping several ports** | A class / `record` marked `[EventHub]` | When you want to register and inject two or more related `EventPort`s or lower-level Hubs in one line |

---

## 1. One-Way Notification: `EventObject` and `EventPort<T>`

Define every event as a `record` that inherits `EventObject`. (A `record` has value equality, but if you give it a reference-type member such as a `List<T>`, its contents can still be mutable, so we recommend giving events immutable values.)

::: tip Watch out for duplicate-definition errors between a C# `record` and `IsExternalInit`
`DIecast.Runtime` bundles `System.Runtime.CompilerServices.IsExternalInit`, so you can normally use `record` without defining it yourself. However, **if your project or another package already has a `public` definition of the same name, a compile conflict (`CS0433` and so on) occurs**, so in that case remove the duplicate definition on the project side.
:::

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;
using VContainer;
using VContainer.Unity;

namespace MyApp.Counters
{
    public sealed record CountChangedEvent(int CurrentValue) : EventObject;

    public sealed class CounterEventInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEvent<CountChangedEvent>();
        }
    }

    public sealed class CounterLogListener : MonoBehaviour, ISubscriberComponent
    {
        EventPort<CountChangedEvent> countChanged;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out countChanged);
        }

        public void Subscribe(SubscriptionContext context)
        {
            countChanged
                .Where(evt => evt.CurrentValue > 0)
                .Subscribe(evt => Debug.Log($"Count updated: {evt.CurrentValue}"))
                .AddTo(context.Lifetime);
        }

        public void EmitSample(int nextValue)
        {
            countChanged.OnNext(new CountChangedEvent(nextValue));
        }
    }
}
```

- **Isolation per instance scope**: an `EventPort<T>` registered in an instance's `LifetimeObject` is created independently for each instance's container, so even if you create several instances from the same `Mold`, they do not get mixed up.
- **Communication between parent and child scopes**: an `EventPort<T>` registered in a parent scope can be injected as it is into components of a child scope.

---

## 2. Request-Response: `EventExchanger<TReq, TRes>` and `Switch`

If you use an `EventExchanger<TReq, TRes>`, which pairs a `RequestEvent` with a `ResponseEvent`, you can register the two ports for request and response in one line, `builder.RegisterEventHub<EventExchanger<TReq, TRes>>()`.

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;
using VContainer;
using VContainer.Unity;

namespace MyApp.Validation
{
    public sealed record QuotaCheckRequest(int RequestId, int RequestedAmount) : RequestEvent;
    public sealed record QuotaCheckResponse(int RequestId, bool Approved, int Remaining) : ResponseEvent;

    public sealed class QuotaInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEventHub<EventExchanger<QuotaCheckRequest, QuotaCheckResponse>>();
        }
    }

    // The responding side: subscribes to Request in Subscribe and returns a Response
    public sealed class QuotaServiceComponent : MonoBehaviour, ISubscriberComponent
    {
        [SerializeField] int limit = 10;
        EventExchanger<QuotaCheckRequest, QuotaCheckResponse> quotaExchanger;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out quotaExchanger);
        }

        public void Subscribe(SubscriptionContext context)
        {
            quotaExchanger
                .AsObservable()
                .Subscribe(req =>
                {
                    bool ok = req.RequestedAmount <= limit;
                    int rem = ok ? limit - req.RequestedAmount : limit;
                    return new QuotaCheckResponse(req.RequestId, ok, rem);
                })
                .AddTo(context.Lifetime);
        }
    }

    // The requesting side: subscribes to Response first, and issues a Request after Subscribed (when the responding side has also subscribed)
    public sealed class QuotaRequesterComponent : MonoBehaviour, ISubscriberComponent
    {
        EventExchanger<QuotaCheckRequest, QuotaCheckResponse> quotaExchanger;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out quotaExchanger);
        }

        public void Subscribe(SubscriptionContext context)
        {
            quotaExchanger.Response
                .Subscribe(res => Debug.Log($"Id={res.RequestId}, Approved={res.Approved}, Remaining={res.Remaining}"))
                .AddTo(context.Lifetime);

            context.Subscribed.Subscribe(() =>
            {
                quotaExchanger.Request.OnNext(new QuotaCheckRequest(1, 4));
            });
        }
    }
}
```

::: warning The shared-port contract of `EventExchanger` (notes for multiple requests and concurrent calls)
- `Request` and `Response` are **shared ports** within the same scope, and no automatic one-to-one matching between a caller and its response is built in.
- If several requesters use it concurrently, design it so that, as in the example above, **a correlation ID such as `RequestId` is included in the events and returned by the responding side**.
- If you call `Request.OnNext` while the responding side is not subscribed, no exception is thrown and no response simply comes back. Always issue the initial request after `context.Subscribed`.
:::

### The `Switch` Extension Method for Inserting R3 Operators

To filter the request stream before passing it on to the response, use `EventBusExtensions.Switch`.

```csharp
quotaExchanger.Request
    .Where(req => req.RequestedAmount > 0)
    .Switch(quotaExchanger.Response)
    .Subscribe(req =>
    {
        bool ok = req.RequestedAmount <= limit;
        int rem = ok ? limit - req.RequestedAmount : limit;
        return new QuotaCheckResponse(req.RequestId, ok, rem);
    })
    .AddTo(context.Lifetime);
```

---

## 3. When Ports Multiply, Bundle Them with `[EventHub]`

You can put two or more related `EventPort<T>`s and lower-level `[EventHub]`s into one class / `record`, mark it `[EventHub]`, and register it all at once with `builder.RegisterEventHub<THub>()`.

```csharp
using DIecast.Events;
using VContainer;
using VContainer.Unity;

namespace MyApp.DocumentEditor
{
    public sealed record DocumentSavedEvent(string Path) : EventObject;
    public sealed record DocumentDirtyChangedEvent(bool IsDirty) : EventObject;
    public sealed record ExportRequest(string Format) : RequestEvent;
    public sealed record ExportResponse(bool Succeeded) : ResponseEvent;

    [EventHub]
    public sealed record DocumentEventHub(
        EventPort<DocumentSavedEvent> Saved,
        EventPort<DocumentDirtyChangedEvent> DirtyChanged,
        EventExchanger<ExportRequest, ExportResponse> Export);

    public sealed class DocumentEventInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            // Validates and registers Saved, DirtyChanged, and Export (including its Request/Response) all at once
            builder.RegisterEventHub<DocumentEventHub>();
        }
    }
}
```

### Conditions That Cause an Error with `[EventHub]`

Validation is split into **① validation of type structure, cycles, and the depth limit** (done both at registration and when generating `link.xml` for a Player build) and **② validation of lifetime conflicts within the same `IContainerBuilder`** (done only when `RegisterEventHub` is called, against the registration state of that Builder). If anything is wrong, it aborts with an exception without registering anything partially.

```mermaid
flowchart TB
    Start["RegisterEventHub&lt;THub&gt;()"]
    Struct["1. Type structure, cycle, and depth check\n(also done at build time)"]
    Life["2. Per-Builder lifetime consistency and idempotent deduplication\n(done only at registration)"]
    Commit["3. Bulk container registration\n(on any problem, nothing is registered and it aborts)"]

    Start --> Struct --> Life --> Commit
```

| Item | Condition that causes an error |
|---|---|
| **Target type** | It is an `abstract` class, or it has two or more `[Inject]` constructors. |
| **Minimum number bundled** | The **total number of arguments of the selected constructor and the `[Inject]` methods is one or fewer** (for a single port, use `RegisterEvent<T>()`). |
| **Argument types** | A general class other than `EventPort<T>` and another `[EventHub]` is mixed in. |
| **Circular dependency** | There is a circular reference such as `HubA → HubB → HubA` (it aborts, showing the dependency path). |
| **Nesting depth limit** | The depth exceeds **8 Hubs including the root** (reaching the next Hub while there are already 8 Hubs on the path) (normal designs never reach this). |
| **Lifetime (`VContainer.Lifetime`) conflict** | The same `EventPort<T>` / Hub is registered twice with different `Lifetime`s (for example `Singleton` and `Transient`) in the same `IContainerBuilder`. With the same `Lifetime`, duplicates are removed idempotently. |
