---
title: SPELs-DIecast Documentation (English)
description: English portal for SPELs-DIecast (com.stonekiln.spels-diecast 1.1+) for Unity 6. Design idea, when it fits, install steps and a map of the Japanese reference.
---

# SPELs-DIecast Reference (English)

**SPELs-DIecast** (`com.stonekiln.spels-diecast`, `1.1+`, MIT License) is a Unity 6 (`6000.3+`) framework for **managing many kinds of objects, and the interactions between them, with dependency injection (DI) and event-driven, reactive programming**. It provides per-object DI scopes, typed object creation, typed event messaging, and pooling. Internally it uses **VContainer (`1.18.0`)** for DI and **R3 (`1.3.1`)** for events; both are installed automatically.

The name comes from its four pillars: **S**copes, **P**refabs, **E**vents, and **L**ifetimes.

::: info English Translation In Progress
The complete technical reference for **SPELs-DIecast `1.1+`** is currently maintained in **Japanese** (`/`). This page is an English summary that follows the current Japanese reference. Full English translations are planned (see [Roadmap](#roadmap)). Use the links below to browse the Japanese guides.
:::

## The Idea: Event Groups

In ordinary DI, you register instances of services and components, and components call each other's methods directly. In SPELs-DIecast, what you register is mainly **a set of events: many kinds of `record` messages, each with its own `EventPort<T>`**. Each component's functionality is extracted as events, and the set of events a component exposes is its **event group** (`EventHub` in code): the window through which the rest of the project interacts with it.

In a project built on SPELs-DIecast, almost all methods of a component are `private`, and the only way to act on it from outside is through events. This gives two benefits:

1. **Changing what happens inside a component does not affect the outside.** Only the events are visible, so the inside can be rewritten freely while the events stay the same.
2. **Groups of functionality can be split or merged independently of component types.** If one component is split into two (or two merged into one) and the event group stays the same, no other component needs to change.

An event group is close to the idea of a *contract* in messaging and interface design: it extracts only the promise ("what can be requested from outside, and what is announced") as types, not the implementation.

The Japanese [Introduction (はじめに)](/introduction) explains this with background on DI and R3 events, two diagrams showing components A and B interacting through the DI container, and an HP / HP-bar example.

## When It Fits

- **Fits**: managing many kinds of objects and their interactions with event-driven, reactive programming. Typical cases are objects that exist in multiple instances at once and each hold several components, events, state, and a lifetime (screens, dialogs, HUDs, actors, items).
- **Does not fit well**: very numerous, very simple objects such as bullets or particles (Unity's `ObjectPool` is enough), small projects with almost no interaction between objects, and projects that cannot use Unity 6 (`6000.3+`) or the Editor-side baking step.

### Advantages

1. Events stay inside each instance's scope, so instances of the same Prefab do not interfere with each other.
2. Components are loosely coupled; subscribers can be added or replaced without touching the sender.
3. Subscription lifetime is automatic (`AddTo(context.Lifetime)`), so unsubscription mistakes and double subscriptions on pool reuse are unlikely.
4. One Prefab (a **Mold**) plus parameters can produce many kinds of objects (for example one "Ball" Mold for basketballs and soccer balls, instead of one Prefab per ball).
5. Initialization order is uniform: injection, view update, subscription, and activation proceed phase by phase across all components.
6. Creation arguments are type-checked, with Editor validation before Play and before builds.
7. Child instances can use services and events registered in parent scopes.
8. Errors carry IDs (`SPELS0007` and so on) with explanations in the Error Reference.

### Disadvantages

1. More to learn: DI, R3 events, scope types, Molds, factories, and the staged lifecycle.
2. A fixed way of writing things; small objects may cost more in boilerplate than they gain.
3. The flow is harder to follow, because you cannot jump from a sender to a receiver by following method calls.
4. Creating an instance costs more (each instance gets its own DI container); pooling reduces this after the first use.
5. An Editor-side baking step is part of the workflow.
6. Constraints: a Mold cannot be nested inside another Mold's Prefab, arguments are limited to 0–3 types with no duplicates, and Molds placed directly in a scene need serializable arguments.
7. VContainer and R3 versions are pinned.

Quantitative evaluation (processing time and development effort) is under way, and results will be added when available.

## Install (OpenUPM, via the Unity Editor)

1. Open **Edit > Project Settings > Package Manager** and add a Scoped Registry:
   - **Name**: `OpenUPM`
   - **URL**: `https://package.openupm.com`
   - **Scopes**: `com.stonekiln`, `org.nuget`, `jp.hadashikick.vcontainer`, `com.cysharp`
2. Open **Window > Package Manager**, switch to **Packages: My Registries**, select **SPELs-DIecast**, and click **Install**. VContainer and R3 are installed with it.

You can check the result in `Packages/manifest.json`. To install from a Git URL instead (for environments that cannot reach OpenUPM), see the Japanese [Getting Started](/getting-started). The current version is `1.1.3`.

## Quick Summary of the Four Pillars

| Pillar | Namespace | What You Can Do |
|---|---|---|
| **Scopes** | `DIecast.Scopes` | Per-instance DI container scopes (`LifetimeObject`) and cross-Canvas UI disposal tracking (`LifetimeOwnership.Track`). |
| **Prefabs** | `DIecast.Prefabs` | Parameterized prefab templates (**Mold**) collected automatically in the Editor, typed `Factory<TDelegate>` / `PooledFactory<TDelegate>`, scene-placed Molds, and Editor `ViewBinding` preview. |
| **Events** | `DIecast.Events` | Scope-isolated `EventObject` records, unidirectional `EventPort<T>`, request-response `EventExchanger`, `[EventHub]` event groups, and optional Input System integration (experimental). |
| **Lifetimes** | `DIecast.Lifetimes` | 7-step synchronous startup (`1.1.0+` activates new Molds at display time so `Awake` runs after injection and subscription), pooling that keeps the instance and its container, subscription lifetime (`AddTo(context.Lifetime)`), and `EndRequest`. |

## Japanese Reference (`1.1+`)

- **[Overview](/)** — Quick code example, advantages and disadvantages, and architecture overview
- **[Introduction（はじめに）](/introduction)** — Background on DI and R3 events, and the design idea: event groups (`EventHub`)
- **[Getting Started](/getting-started)** — OpenUPM (Editor UI, `manifest.json`) / Git URL installation, recommended folder layout (`DependencyConfig`), and the minimal sample
- **[Core Concepts](/concepts)** — Instances as a pair of physical (Mold hierarchy) and abstract (scope) parts, `Mold` vs regular Prefab, subscription lifetime, and pool reuse
- **[Scopes & Ownership](/scopes)** — `Install` / `Register`, `LifetimeOwnership.Track`
- **[Prefabs, Molds & Preview](/prefabs-and-molds)** — Choosing `Factory` / `PooledFactory` / scene placement, serializable arguments, `ViewBinding` preview
- **[Events & EventHub](/events)** — `EventPort<T>`, `EventExchanger`, `[EventHub]` validation
- **[Lifetimes & Pooling](/lifetimes-and-pooling)** — 7-phase lifecycle, `Awake` timing (`1.1.0+`), pooling and parent-child return rules
- **[Input System Integration](/input-system)** — Optional `DIECAST_INPUT_SYSTEM` map leases, priority, UI gate (experimental)
- **[Diagnostics & Guards](/diagnostics)** — Symptom-first troubleshooting, nested Mold prohibition, placement/play/build guards
- **[Error Reference](/errors)** — Japanese explanations for `1.1.2+` English exception/log IDs (`SPELS0001`–)
- **[Public API & Migration](/api-and-changelog)** — Public API reference, Profiler markers (`1.0.1+`), and notes for `1.0.0` and later
- **[Legacy (before 1.0.0)](/legacy)** — Migration notes for `0.x` releases

## Roadmap {#roadmap}

- **This site is written for people using SPELs-DIecast for the first time.** It focuses on installation, concepts, usage, and troubleshooting.
- **Material for AI tools**: a separate site or Markdown, designed for AI tools that can load a large amount of context and start developing with SPELs-DIecast right away, is planned. Until then, `llms-full.txt` is a provisional option.
- **Evaluation results** will be added to the advantages and disadvantages above.
- **Full English translation** of the reference is planned.

## Links

- **[GitHub Repository (`stonekiln/SPELs-DIecast`)](https://github.com/stonekiln/SPELs-DIecast)**
- **[`llms-full.txt` (Japanese Full Reference for AI / LLMs)](/llms-full.txt)**
