---
title: Introduction (Background and Design Idea)
description: The basics of DI and R3 events, how SPELs-DIecast differs from ordinary DI, its design idea (event groups), a diagram of components and the DI container, an HP example, and its strengths.
---

# Introduction (Background and Design Idea)

This page is for people using SPELs-DIecast for the first time. Before getting into usage, it gives you **a picture of what the framework is aiming for**. You do not need any prior experience with DI or events. Reading takes about 5 to 10 minutes.

---

## 1. Background (Briefly)

SPELs-DIecast is built on two things: **DI (dependency injection)** and **R3 events**. You do not need to memorize the details. If you know the following two ideas, you can read the rest of this site.

### 1.1 What Is DI (Dependency Injection)?

DI is a mechanism in which a component **does not create the things it needs by itself but is handed them from outside**. The object that hands them out is the **DI container**. You can think of it in two steps:

1. **Register**: tell the container, "I can hand this out."
2. **Inject**: a component that needs it receives it from the container.

```csharp
// 1. Register: tell the container that a ScoreService can be handed out (VContainer syntax)
containerBuilder.Register<ScoreService>(Lifetime.Singleton);
containerBuilder.Register<ScoreView>(Lifetime.Singleton);

// 2. Inject: ScoreView does not create a ScoreService; it receives one from the container
public class ScoreView
{
    readonly ScoreService scoreService;

    public ScoreView(ScoreService scoreService)
    {
        this.scoreService = scoreService;
    }
}
```

### 1.2 R3 Events

Events connect "the side that announces something happened" and "the side that wants to know" without either knowing the other. The sender pushes a value with `OnNext`, and the receiver waits for it with `Subscribe`.

```csharp
var scoreChanged = new Subject<int>();

// Receiver: register what to do when a value arrives (subscribe)
scoreChanged.Subscribe(score => Debug.Log("Score: " + score));

// Sender: push a value. It reaches the subscriber, and "Score: 10" appears in the Console
scoreChanged.OnNext(10);
```

A subscription should be released when you are done with it. If you do not, the handler keeps being called after it is no longer needed. SPELs-DIecast releases subscriptions for you automatically.

### 1.3 Learn More

For details on each, see the official resources.

- **VContainer** (DI container): [Official documentation (Japanese)](https://vcontainer.hadashikick.jp/ja/) / [English](https://vcontainer.hadashikick.jp/)
- **R3** (events): There is no separate documentation site; the [README on GitHub](https://github.com/Cysharp/R3) is the official explanation (English). These sections are useful for reading this site:
  - [Core Interface](https://github.com/Cysharp/R3#core-interface) (the basics of `Subscribe` and `OnNext`)
  - [Subjects](https://github.com/Cysharp/R3#subjectsreactiveproperty) (`Subject` and `ReactiveProperty`)
  - [Disposable](https://github.com/Cysharp/R3#disposable) (releasing subscriptions)
  - [Operator Reference](https://github.com/Cysharp/R3#operator-reference) (a list of operators such as `Where`)
  - [Unity](https://github.com/Cysharp/R3#unity) (using R3 in Unity)

---

## 2. How SPELs-DIecast Differs from Ordinary DI

What you register in DI is usually **instances of services and components**. Components interact by **calling methods directly** on the instances injected into them.

What you register in SPELs-DIecast is **a set of event channels (`EventPort<T>`) that carry many kinds of `record` messages**. Components interact not by calling each other but by **sending and receiving events**.

| | Ordinary DI | SPELs-DIecast |
|---|---|---|
| **What you register** | Instances of services and components | A set of event channels that carry messages (`record`s) |
| **How components interact** | Call methods on the injected instance directly | Send and receive events |
| **What a component knows about its counterpart** | Its type and methods | Only the event types |
| **Component methods** | Methods called from outside are `public` | Almost all `private` (outside code acts on it only through events) |

---

## 3. Design Idea and Aims

### What Is an Event Group?

In SPELs-DIecast, **the functionality of each component is extracted as events.** The set of those events becomes the component's **window** to the rest of the project. This site calls such a set an **event group** (`EventHub` in code).

::: tip An event group is close to the idea of a "contract"
An event group is close to the idea of a "contract" that is often used in messaging and interface design. It extracts, as types, only the promise of "what can be requested from outside, and what is announced", not the inside (the implementation) of the component. As long as the promise does not change, the inside can be rewritten freely.
:::

### Outside Code Acts Only Through Events

In a project that uses SPELs-DIecast, **almost all methods of a component are `private`.** Interference from outside is limited to actions through events.

This lets you do two things:

1. **Changing the processing inside a component does not affect the outside.** Only events are visible from outside, so as long as the events stay the same, the inside can be rewritten freely.
2. **Groups of functionality can be split or merged independently of component types.** If you split one component into two, or merge two into one, and the event group stays the same, other components need no changes.

### An Analogy: Order Tickets in a Restaurant

Suppose a waiter instructs the kitchen **directly**: "You there, put that pot on the fire." Every time the division of work in the kitchen changes, the way the waiter gives instructions has to change too.

If the waiter instead hands over an order ticket (a `record`), all the waiter does is "hand over a ticket." Whether the kitchen has one cook or three, and who does what, can change, and **as long as the ticket stays the same, the waiter changes nothing.** The rules for the ticket correspond to the event group.

### The Form in Code

In code, an event group is a `record` marked `[EventHub]` that bundles related `EventPort<T>`s. For a small component with only one port, a single `EventPort<T>` is enough.

::: info Not every method is `private`
Methods that SPELs-DIecast calls, such as `Injection` and `Subscribe`, are `public`. They are the fixed entry points through which the framework initializes a component, and other components do not call them.
:::

---

## 4. Diagrams: Components A and B and the DI Container

Two diagrams show how **component A**, which manages HP, and **component B**, which displays an HP bar, act on each other through the event group inside the DI container.

### Diagram 1: Registration and Injection

The DI container holds one event group. A and B are injected with **the same event group**.

```mermaid
flowchart TB
    subgraph Container["DI container (an instance's scope)"]
        Hub["Event group (EventHub)\n- HP changed (HpChangedEvent)\n- Damage requested (DamageRequestedEvent)"]
    end
    A["Component A\n(manages HP)"]
    B["Component B\n(shows the HP bar)"]

    Container -->|"Inject: hand over the same event group"| A
    Container -->|"Inject: hand over the same event group"| B
```

### Diagram 2: Interaction at Runtime

A and B **do not know each other.** All they know is the event types.

```mermaid
flowchart TB
    A["Component A\n(manages HP)"]
    Hub["Event group (inside the DI container)"]
    B["Component B\n(shows the HP bar)"]

    B -.->|"1. Subscribe first"| Hub
    A -->|"2. Send HpChangedEvent (OnNext)"| Hub
    Hub -->|"3. Deliver HpChangedEvent"| B
```

A does not call B, and B does not reference A. The only thing connecting the two is the events in the event group.

---

## 5. Example: HP and an HP Bar

### Calling Each Other Directly (for comparison)

The HP bar knows the `Health` type directly, and the attacker also calls a `Health` method directly.

```csharp
public class Health : MonoBehaviour
{
    public int Current { get; private set; } = 100;
    public int Max { get; } = 100;

    // A public method called directly from outside
    public void Damage(int amount) => Current = Mathf.Max(0, Current - amount);
}

public class HpBar : MonoBehaviour
{
    [SerializeField] Health health;   // references the Health type directly
    [SerializeField] Image fill;

    void Update() => fill.fillAmount = health.Current / (float)health.Max;
}

// Attacker: health.Damage(10);   <- depends on the Health type
```

If you change the inside of `Health` (for example, adding a shield and changing how damage is calculated), every place that calls `Damage` may be affected.

### Interacting Through Events

**1. Define the event group** (in one place per scope).

```csharp
using DIecast.Events;
using VContainer;
using VContainer.Unity;

public sealed record DamageRequestedEvent(int Amount) : EventObject;
public sealed record HpChangedEvent(int Current, int Max) : EventObject;

[EventHub]
public sealed record HealthEventHub(
    EventPort<DamageRequestedEvent> DamageRequested,
    EventPort<HpChangedEvent> HpChanged);

public sealed class HealthEventInstaller : IInstaller
{
    public void Install(IContainerBuilder builder)
    {
        builder.RegisterEventHub<HealthEventHub>();
    }
}
```

**2. Component A (manages HP).** Its methods are `private`.

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;

public sealed class Health : MonoBehaviour, ISubscriberComponent
{
    [SerializeField] int max = 100;

    int current;
    EventPort<DamageRequestedEvent> damageRequested;
    EventPort<HpChangedEvent> hpChanged;

    public void Injection(InjectableResolver resolver)
    {
        resolver.Inject(out damageRequested);
        resolver.Inject(out hpChanged);
    }

    public void Subscribe(SubscriptionContext context)
    {
        current = max;
        damageRequested.Subscribe(e => ApplyDamage(e.Amount)).AddTo(context.Lifetime);
        context.Subscribed.Subscribe(() => hpChanged.OnNext(new HpChangedEvent(current, max)));
    }

    // Cannot be called from outside. Damage arrives only through DamageRequestedEvent
    void ApplyDamage(int amount)
    {
        current = Mathf.Max(0, current - amount);
        hpChanged.OnNext(new HpChangedEvent(current, max));
    }
}
```

**3. Component B (shows the HP bar).** It does not know `Health`.

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;
using UnityEngine.UI;

public sealed class HpBar : MonoBehaviour, ISubscriberComponent
{
    [SerializeField] Image fill;

    EventPort<HpChangedEvent> hpChanged;

    public void Injection(InjectableResolver resolver)
    {
        resolver.Inject(out hpChanged);
    }

    public void Subscribe(SubscriptionContext context)
    {
        hpChanged
            .Subscribe(e => fill.fillAmount = e.Current / (float)e.Max)
            .AddTo(context.Lifetime);
    }
}
```

**4. The attacker** just sends an event.

```csharp
damageRequested.OnNext(new DamageRequestedEvent(10));
```

### Splitting the Inside Does Not Change the Outside

Suppose that later you want to split `Health` into two components: "HP management" and "shield-based damage reduction". If both act through `DamageRequestedEvent` and `HpChangedEvent`, **`HpBar` and the attacker need no changes at all.** Merging the two back into one works the same way. This is because the event group, not the component types, decides how functionality is grouped.

---

## 6. Strengths of This Design

- **Changes inside do not leak outside.** The effect of a change stays within that component.
- **Splitting, merging, and replacing functionality is easy.** You can rearrange components freely while keeping the event group, regardless of component types.
- **Components are easy to test on their own.** In a test, you only send events and check the events that come back.
- **The list of "what it can do" doubles as a specification.** Look at each scope's event group (in the recommended layout, the `Event/` folder under `DependencyConfig`; see [Getting Started](/en/getting-started)) to see what you can ask an object to do and what happens.
- **You can observe what is happening in one place.** Subscribe to an event channel, and you can check every action that occurred in that scope.
- **Everything stays inside each instance.** However many instances of the same Prefab you spawn, events stay inside each instance's scope and do not mix ([Core Concepts](/en/concepts)).

::: warning There are caveats too
- **The flow becomes harder to follow.** You cannot jump from a sender to a receiver by following method calls, so you need to look up "who receives this event?"
- **You need to design the granularity of events.** Too fine, and events multiply; too coarse, and the idea of a window loses its meaning.

Other advantages and disadvantages are summarized in the [Overview](/en/#merits).
:::

---

## 7. Where to Read Next

1. **[Getting Started](/en/getting-started)**: install the package and run the minimal sample.
2. **[Core Concepts](/en/concepts)**: understand instance scopes, Molds, and subscription lifetime.
3. **[Events & EventHub](/en/events)**: the details of sending and receiving events and of event groups (`[EventHub]`).
