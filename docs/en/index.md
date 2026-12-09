---
title: SPELs-DIecast Documentation (English)
description: English documentation portal for SPELs-DIecast (com.stonekiln.spels-diecast 0.6.1+) for Unity 6.
---

# SPELs-DIecast Reference (English)

**SPELs-DIecast** (`com.stonekiln.spels-diecast`, `0.6.1+`) is an MIT-licensed framework for **Unity 6 (`6000.3+`)** built on top of **VContainer (`1.18.0`)** and **R3 (`1.3.1`)**. It integrates four orthogonal pillars—**S**copes, **P**refabs, **E**vents, and **L**ifetimes—with compile/bake-time static validation (`MoldBaker`, `PlacedMoldChecker`) and zero runtime hierarchy rescanning.

::: info English Translation Status (Phase 2)
The complete 10-page technical reference for **SPELs-DIecast `0.6.1+`** is currently published in **Japanese** (`/`). Full English translations for all 10 pages are scheduled for the next documentation phase. Use the language switcher in the top navigation bar or the direct links below to browse the complete Japanese reference.
:::

## Quick Summary of the Four Pillars

| Pillar | Namespace (Depth 2) | Core Responsibility |
|---|---|---|
| **Scopes** | `DIecast.Scopes` | Per-entity DI container scopes (`LifetimeObject` with explicit `Prepare`/`Build`), scene bootstrap (`MoldSceneBootstrap`), and cross-Canvas UI disposal tracking (`LifetimeOwnership.Track`). |
| **Prefabs** | `DIecast.Prefabs` | Pre-baked parameterized prefab abstractions (**Mold**), `MoldMetadata`, `[MoldArgument]`, typed `Factory<TDelegate>` / `PooledFactory<TDelegate>`, scene-placed Molds, and Editor `ViewBinding` preview. |
| **Events** | `DIecast.Events` | Scope-isolated immutable `EventObject` records, unidirectional `EventPort<T>`, request-response `EventExchanger`, and `[EventHub]` registration with lifetime & cycle verification. |
| **Lifetimes** | `DIecast.Lifetimes` | Deterministic 7-step synchronous initialization (`LifecycleRunner`), container-preserving `LifetimePool`, per-lease subscription lifetime (`UsageLifetime`), and `EndRequest` (`hub.End`). |

## Complete Japanese Reference (`v0.6.1+`)

- **[G-01: Overview](/)** — Architecture overview, the three structural Unity challenges solved, and the 4-pillar model
- **[G-02: Getting Started](/getting-started)** — Unity 6 (`6000.3`) UPM Git URL installation, `scopedRegistries`, optional `com.cysharp.r3`, `ProjectSettings`, and minimal sample
- **[G-03: Core Concepts](/concepts)** — Why `Mold` keeps its name under `DIecast.Prefabs`, `LifetimeObject` vs `UsageLifetime`, and Editor pre-baking
- **[G-04: Scopes & Ownership](/scopes)** — `LifetimeObject`, `MoldSceneBootstrap`, and `LifetimeOwnership.Track`
- **[G-05: Prefabs, Molds & Preview](/prefabs-and-molds)** — `MoldMetadata`, `[MoldArgument]`, `ILifetimeSpawner`, `Factory` / `PooledFactory`, scene-placed Molds, and `ViewBinding`
- **[G-06: Events & EventHub](/events)** — `EventObject` records, `EventPort<T>`, `EventExchanger`, and `[EventHub]` static cycle/lifetime checks
- **[G-07: Lifetimes & Pooling](/lifetimes-and-pooling)** — 7-phase synchronous lifecycle, `LifetimePool`, `UsageLifetime`, `EndRequest` vs `DestroyRequest`, and parent-child pooling contracts
- **[G-08: Input System Integration](/input-system)** — Optional `DIECAST_INPUT_SYSTEM` map leases, priority, UI press filtering, and event code generation
- **[G-09: Diagnostics & Guards](/diagnostics)** — `MoldBaker`, nested Mold prohibition (`0.6.0`), `PlacedMoldChecker` (`0.6.1`), Play/Build guards, and troubleshooting catalog
- **[G-10: Public API & Migration](/api-and-changelog)** — Complete depth-2 public API inventory and `0.1.0`–`0.6.1+` changelog & migration tables

## Machine-Readable Full Reference & Repository

- **[`llms-full.txt` (Full Japanese Reference in Single Plaintext)](/llms-full.txt)**
- **[GitHub Repository (`stonekiln/SPELs-DIecast`)](https://github.com/stonekiln/SPELs-DIecast)**
