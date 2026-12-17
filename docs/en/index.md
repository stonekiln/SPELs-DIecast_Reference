---
title: SPELs-DIecast Documentation (English)
description: English portal for SPELs-DIecast (com.stonekiln.spels-diecast 1.1+) for Unity 6.
---

# SPELs-DIecast Reference (English)

**SPELs-DIecast** (`com.stonekiln.spels-diecast`, `1.1+`, MIT License) is a Unity 6 (`6000.3+`) framework built on **VContainer (`1.18.0`)** and **R3 (`1.3.1`)**. It integrates four pillars—**S**copes, **P**refabs, **E**vents, and **L**ifetimes—with automatic Mold collection in the Editor and static play/build validation.

::: info English Translation In Progress
The complete technical reference for **SPELs-DIecast `1.1+`** is currently maintained in **Japanese** (`/`). Full English translations are planned for a future phase. Use the language switcher in the top bar or the links below to browse the Japanese guides.
:::

## Quick Summary of the Four Pillars

| Pillar | Namespace | What You Can Do |
|---|---|---|
| **Scopes** | `DIecast.Scopes` | Per-entity DI container scopes (`LifetimeObject`) and cross-Canvas UI disposal tracking (`LifetimeOwnership.Track`). |
| **Prefabs** | `DIecast.Prefabs` | Pre-baked parameterized prefab templates (**Mold**), typed `Factory<TDelegate>` / `PooledFactory<TDelegate>`, scene-placed Molds, and Editor `ViewBinding` preview. |
| **Events** | `DIecast.Events` | Scope-isolated `EventObject` records, unidirectional `EventPort<T>`, request-response `EventExchanger`, `[EventHub]` bundles, and optional Input System integration (experimental). |
| **Lifetimes** | `DIecast.Lifetimes` | 7-step synchronous startup (`1.1.0+` activates new Molds at display time so `Awake` runs after injection/subscription), container-preserving pooling, `UsageLifetime`, and `EndRequest`. |

## Japanese Reference (`1.1+`)

- **[Overview](/)** — Quick code example, problem-solution guide, and architecture overview
- **[Introduction（はじめに）](/introduction)** — Background on DI and R3 events, and the design idea: event groups (`EventHub`) as the only way components act on each other
- **[Getting Started](/getting-started)** — OpenUPM (`1.1+`) / Git URL installation, setup checks, and minimal sample
- **[Core Concepts](/concepts)** — Entity scopes, `Mold` vs regular Prefab, `LifetimeObject` vs `UsageLifetime`
- **[Scopes & Ownership](/scopes)** — `Install` / `Register`, `LifetimeOwnership.Track`
- **[Prefabs, Molds & Preview](/prefabs-and-molds)** — Choosing `Factory` / `PooledFactory` / scene placement, `ViewBinding` preview
- **[Events & EventHub](/events)** — `EventPort<T>`, `EventExchanger`, `[EventHub]` validation
- **[Lifetimes & Pooling](/lifetimes-and-pooling)** — 7-phase lifecycle, `Awake` timing (`1.1.0+`), pooling and parent-child return rules
- **[Input System Integration](/input-system)** — Optional `DIECAST_INPUT_SYSTEM` map leases, priority, UI gate (experimental)
- **[Diagnostics & Guards](/diagnostics)** — Symptom-first troubleshooting, nested Mold prohibition, placement/play/build guards
- **[Error Reference](/errors)** — Japanese explanations for `1.1.2+` English exception/log IDs (`SPELS0001`–)
- **[Public API & Migration](/api-and-changelog)** — Public API reference, Profiler markers (`1.0.1+`), and migration tables

## Links

- **[GitHub Repository (`stonekiln/SPELs-DIecast`)](https://github.com/stonekiln/SPELs-DIecast)**
- **[`llms-full.txt` (Japanese Full Reference for AI / LLMs)](/llms-full.txt)**
