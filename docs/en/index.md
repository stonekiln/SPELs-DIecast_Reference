---
title: Overview
description: Overview of SPELs-DIecast (com.stonekiln.spels-diecast 1.1+), a minimal code example, when it fits and when it does not, the advantages and disadvantages of combining dependency injection with event-driven programming, the four pillars, and a guide to the documentation.
---

# SPELs-DIecast Reference

**SPELs-DIecast** (`com.stonekiln.spels-diecast`, `1.1+`, MIT License) is a Unity framework (**Unity 6, `6000.3+`**) for **organizing the management of many kinds of objects, and the interactions between them, with dependency injection (DI) and event-driven, reactive programming.** It handles per-Prefab DI scopes, creation with typed arguments, typed event messaging, and pooling together. Internally it uses **VContainer** (`1.18.0`) for DI and **R3** (`1.3.1`) for events, and both are installed automatically.

> The name **SPEL** comes from the four pillars (**S**copes / **P**refabs / **E**vents / **L**ifetimes). In code you use only four namespaces: **`using DIecast.Scopes;` / `DIecast.Prefabs;` / `DIecast.Events;` / `DIecast.Lifetimes;`**.

---

## SPELs-DIecast in 10 Lines

A minimal example that registers a Prefab as a "template that takes typed arguments" (a **Mold**) and lends it out with arguments from a `PooledFactory`.

```csharp
using System;
using DIecast.Prefabs;
using UnityEngine;

public class NoticeSpawner : MonoBehaviour, ILifetimeSpawner
{
    [Mold("UI/Notice")] PooledFactory<Action<string>> noticePool;

    public void SpawnConfigure(SpawnerBuilder builder)
    {
        builder.Register().Inject(out noticePool, maxRetained: 32);
    }

    public void Show(string message) => noticePool.Spawn(message);
}
```

This is what happens in this code:

| Code | What happens at runtime |
|---|---|
| `[Mold("UI/Notice")]` | Points to `UI/Notice.prefab` in the Mold folder (default `Assets/DIecastMolds`). The mapping between the Prefab and the field is read from information the Editor saved in advance, so nothing searches folders at runtime. |
| `SpawnConfigure` | Called once when the scope that this spawner belongs to starts. `Inject(out noticePool, maxRetained: 32)` assigns a `PooledFactory` to the field. `32` means up to 32 instances that have finished being used are kept waiting. |
| `noticePool.Spawn(message)` | Reuses a waiting instance if there is one, and creates a new one if not. When creating a new one, it makes a `GameObject` for the scope, calls `Instantiate` on the Mold, and builds the DI container. In both cases it then injects `message` (a `string`) into the components, registers their subscriptions, and shows the instance. |
| The instance sends `EndRequest` | Its subscriptions are released, it is hidden, and it returns to the pool. If 32 are already waiting, it is destroyed instead. |

The Mold side needs a scope type that declares the argument type (a `LifetimeObject` subclass marked `[MoldArgument(typeof(string))]`). How to write it is explained step by step in [Getting Started](/en/getting-started).

---

## Problems It Addresses and the Matching Features

| Problems that often come up in Unity development | SPELs-DIecast's approach |
|---|---|
| When you spawn the same Prefab several times, events and state get mixed up between instances | **Scopes (`DIecast.Scopes`)**: each instance has its own independent DI scope (`LifetimeObject`) and can inherit common services from the parent scope. UI moved to another `Canvas` is also tracked for destruction with `LifetimeOwnership.Track`. |
| Forgetting to call an initialization method after `Instantiate`, or getting an argument type wrong, is not noticed until runtime | **Prefabs (`DIecast.Prefabs`)**: declare 0 to 3 arguments with `[Mold]` and `[MoldArgument]`. Delegate types are checked at compile time; the match between Prefabs and arguments is checked at Rebuild, before Play, and before builds. |
| Finding and registering the Prefabs you use becomes manual work | **Automatic Mold collection (Editor)**: the Editor collects the Molds placed in scenes and those named with `[Mold("...")]` and serializes them in advance. You just put them in the designated folder, and only the Molds you need go into the build. |
| State breaks because of `Awake` / `OnEnable` / `Start` ordering dependencies, or subscriptions that were not released on return to the pool | **Events / Lifetimes (`DIecast.Events` / `DIecast.Lifetimes`)**: initialization is aligned across seven synchronous phases, and on reuse only the "usage period of one use (`UsageLifetime`)" and the arguments are swapped while the `GameObject` and the fixed DI container are kept. |

---

## When It Fits and When It Does Not

- **Fits**: when you want to manage many kinds of objects and process their interactions with event-driven, reactive programming. Objects that exist in multiple instances at once, each holding several components, events, state, and a lifetime (screens, dialogs, HUDs, actors, items, and so on), are typical cases.
- **Does not fit well**: in the following cases, the effect is less likely to justify the effort of adopting it.
  - Very numerous, individually simple, lightweight objects such as bullets or particles (Unity's standard `UnityEngine.Pool.ObjectPool` is enough).
  - Small projects where objects hardly interact with each other (loose coupling through events brings no benefit).
  - Projects that cannot use Unity 6 (`6000.3+`) or cannot adopt the Editor-side pre-baking steps.

Decide whether to adopt it by looking at the "Advantages" and "Disadvantages" in the next section. When adding it to an existing project, you can also try it on one newly built screen or feature.

---

## Dependency Injection × Event-Driven Programming: What SPELs-DIecast Aims For

Using VContainer and R3 is not the goal of SPELs-DIecast in itself. **Dependency injection and event-driven programming each have weaknesses on their own, and combining them makes up for each other's weaknesses**, so SPELs-DIecast is a framework that makes that synergy easy to use in Unity.

- With **dependency injection alone**, components hold references to each other and call each other directly, so the web of references gets more complicated as interactions grow.
- With **event-driven programming alone**, the whole project shares one event channel, so when you spawn the same Prefab several times, reactions get mixed up between instances.
- **Combined**, the event channels are registered in each instance's DI scope. Components do not know each other; they know only the event types.

The main thing SPELs-DIecast registers in DI is an event group (a set of events that serves as a component's window): channels that carry many kinds of `record` messages. The idea, diagrams, and an HP and HP-bar example are explained in the **[Introduction (Background and Design Idea)](/en/introduction)**. We recommend reading that first.

### Advantages {#merits}

1. **Events stay inside each instance.** However many instances of the same Prefab you spawn, they do not react to each other.
2. **Components are loosely coupled.** Components only need to know the event types, so you can add or replace subscribing components without changing the sending code.
3. **Subscription lifetime is managed automatically.** Just add `AddTo(context.Lifetime)` and subscriptions are released when the instance ends. Forgotten releases and double subscriptions on pool reuse become unlikely.
4. **Create one Prefab and make many kinds of objects with parameters.** You can multiply objects that differ only in appearance or numbers without duplicating Prefabs (see the ball example in [Core Concepts](/en/concepts)).
5. **Initialization order is uniform.** Injection, view updates, subscription registration, and showing proceed phase by phase across all components, so you do not have to rely on the execution order of `Awake` or `Start`.
6. **Creation arguments are protected by types.** Mismatched argument types and missing Prefab mappings are stopped by Editor checks and by guards before Play and before builds.
7. **Children can use the parent's common services and events.** Instances form a hierarchy, and children can be injected with what is registered in the parent's scope.
8. **Failures are easy to track down.** Exceptions and Console warnings carry IDs (such as `SPELS0007`), and the [Error Reference](/en/errors) explains causes and fixes.

### Disadvantages {#demerits}

1. **There is more to learn.** Beyond the basics of DI (VContainer) and events (R3), you need to learn scope types, Molds, factories, and the staged lifecycle.
2. **A fixed way of writing is required.** For small objects with few components, writing scope types and installers costs more effort than it saves.
3. **The flow becomes harder to follow.** With event-driven programming, you cannot follow function calls from the sender to the receiver. You need to look up "who subscribes to this event?"
4. **Creating one instance has a cost.** Each instance gets its own DI container, so it is not suited to large numbers of simple objects. Pooling makes the second and later creations lighter, but the start-of-use processing still runs on every use.
5. **You need to follow the Editor-side pre-baking steps.** You put Molds in a designated folder and commit the generated catalogs, among other steps.
6. **There are constraints.** A Mold cannot be nested inside another Mold. Creation arguments are limited to 0 to 3, and you cannot use the same type twice. A Mold placed directly in a scene can have only serializable arguments.
7. **You are tied to the versions of the dependency packages.** The versions of VContainer and R3 that it works with are fixed.

::: info Evaluation by measurement will be added later
An evaluation that compares processing time and ease of development with concrete numbers is currently under way. Results will be added to this section as soon as they are ready ([Roadmap](#roadmap)).
:::

---

## Overall Structure (Editor Pre-Baking → Four Runtime Pillars)

```mermaid
flowchart TB
    Editor["Editor automation\n(automatic Mold collection, pre-serialization, checks before Play and build)"]
    Scopes["Scopes (DIecast.Scopes)\nper-instance DI scopes, ownership tracking"]
    Prefabs["Prefabs (DIecast.Prefabs)\nMold, Factory / PooledFactory, scene placement"]
    Events["Events (DIecast.Events)\nEventPort, EventExchanger, EventHub, input integration"]
    Lifetimes["Lifetimes (DIecast.Lifetimes)\n7-phase start, subscription lifetime, reuse pools"]

    Editor ==> Prefabs
    Prefabs --> Scopes
    Scopes --> Events
    Scopes --> Lifetimes
```

---

## Reading Order (from Installation to Operation)

1. **[Learn the idea: Introduction](/en/introduction)**: the basics of DI and R3 events, how it differs from ordinary DI, and the design idea (event groups).
2. **[Install: Getting Started](/en/getting-started)**: install through OpenUPM, run the minimal sample, and see the output in the Console.
3. **[Learn how it works: Core Concepts](/en/concepts)**: how to choose between a `Mold` and a regular Prefab (the ball example), and subscription lifetime.
4. **Move on to the feature you want to use**:
   - **[Scopes & Ownership](/en/scopes)** — how to write `Install` / `Register`, tracking UI moved to another `Canvas`
   - **[Prefabs, Molds & Preview](/en/prefabs-and-molds)** — choosing between `Factory` / `PooledFactory` / scene placement, `ViewBinding` preview
   - **[Events & EventHub](/en/events)** — one-way `EventPort`, request-response `EventExchanger`, `[EventHub]`
   - **[Lifetimes & Pooling](/en/lifetimes-and-pooling)** — the seven-phase start, the `Awake` position since `1.1.0+`, return and parent-child pool rules
   - **[Input System Integration](/en/input-system)** — sharing, exclusivity, and priority of Action Maps, and the UI gate (optional integration, experimental)
5. **[Fix errors: Diagnostics & Guards](/en/diagnostics)** / **[Error Reference](/en/errors)**: symptom-based fixes for stopped Play, interrupted builds, and placement errors, and a reverse lookup for the `1.1.2+` exception IDs (`SPELS0001` onward).
6. **[Check the API and migration: Public API & Migration](/en/api-and-changelog)**: the list of main public APIs, Profiler markers, and the changes per version since `1.0.0`. If you are updating from `0.x`, see [Legacy](/en/legacy).

::: tip When you use your own `.asmdef`
`Assembly-CSharp` can use it with no extra setup. When referencing it from your own `.asmdef`, add `DIecast.Runtime` to Assembly Definition References (and `DIecast.Runtime.InputSystem` / `DIecast.Runtime.InputSystem.UI` if you use the Input System integration).
:::

---

## Roadmap {#roadmap}

- **What this site is for**: this reference is written for **people using SPELs-DIecast for the first time**. It focuses on installation, concepts, usage, and what to do when something goes wrong.
- **Material for AI tools**: a separate site or Markdown is planned for people who want an AI to start developing with SPELs-DIecast right away: a document that an AI able to load a large amount of context can read in one go and start development. Until then, [`llms-full.txt`](/llms-full.txt) is available as a provisional option.
- **Adding evaluation results**: the results of the experiments comparing processing time and ease of development will be added to the "Advantages and Disadvantages" section.
- **English version**: an English version with the same content as the Japanese reference is published. Whenever the Japanese version is changed, the English version is changed at the same time.
