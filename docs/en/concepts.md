---
title: Core Concepts
description: Per-instance DI scopes, how to choose between a Mold and a regular Prefab, subscription lifetime, and automatic Mold collection with pre-serialization.
---

# Core Concepts

This page explains **four concepts** that help you use SPELs-DIecast without getting lost.

> **Terminology note**: In this reference, one instance created from a Mold is called an **instance**, and one period of use of a pooled instance (`Spawn` to `EndRequest`) is called one **use**.

---

## 1. Per-Instance DI Scopes and the Parent-Child Hierarchy

In Unity, many instances made from the same Prefab (windows, list items, actors, and so on) exist at the same time. If the whole scene uses a single DI container, events and state easily get mixed up between instances.

In SPELs-DIecast, **each instance created from a Mold has its own DI scope.**

### An Instance Is a "Physical" and an "Abstract" Part Overlapped

One instance is a pair of the following two parts.

| Layer | What it is | What it holds |
|---|---|---|
| **Physical** | The `GameObject` hierarchy created from the Mold | The appearance and the `MonoBehaviour` components |
| **Abstract** | The scope (`LifetimeObject`) | The instance's own DI container, `EventPort`s, and usage lifetime |

A physical hierarchy alone, or a scope alone, is not called an instance. Only when the two overlap do they become one instance.

```mermaid
flowchart TB
    subgraph Individual["One instance (created from a Mold)"]
        direction TB
        Abstract["Abstract: scope (LifetimeObject)\nDI container, EventPorts, usage lifetime"]
        Physical["Physical: the Mold's GameObject hierarchy\nappearance, MonoBehaviour components"]
        Abstract <-->|"overlap to form one instance"| Physical
    end
```

### Parent and Child Line Up in the Same Direction in Both Layers

Instances form a hierarchy. **A child instance is created "inside" its parent instance.** The physical part is placed under the parent's hierarchy and the abstract part under the parent's scope, so both parent-child relationships agree.

```mermaid
flowchart TB
    subgraph Root["Root (built automatically at scene start: RootLifetimeScope)"]
        direction TB
        subgraph Parent["Parent instance"]
            direction TB
            ParentLayers["Abstract: the parent's scope (holds shared services and events)\nPhysical: the parent Mold's hierarchy"]
            subgraph Child1["Child instance 1"]
                Child1Layers["Abstract: child 1's scope\nPhysical: child 1's Mold hierarchy"]
            end
            subgraph Child2["Child instance 2"]
                Child2Layers["Abstract: child 2's scope\nPhysical: child 2's Mold hierarchy"]
            end
        end
    end
```

- **Sibling instances are isolated**: child instances 1 and 2 each register their own `EventPort<T>`s and services in their own scope, so they do not interfere with each other.
- **Parents are inherited**: a child's scope can be injected with the shared services and events registered in the parent's scope (and in the Root) as they are.
- **When a parent ends, its children end too**: when a parent instance ends, the child instances inside it end first.

### How Instances Are Created (Three Kinds)

What is actually created differs a little by kind of instance.

| Kind | Where the abstract part (scope) goes | Where the physical part (Mold hierarchy) goes | Parent scope |
|---|---|---|---|
| **Root** | Attached to a `GameObject` used for scene startup | None | None |
| **A Mold placed in a scene** | **The scope is attached directly** to the placed Mold's `GameObject` (the physical and abstract parts are on the same `GameObject`) | Stays where it was placed | The nearest parent placed Mold, or the Root if there is none |
| **A Mold created with `Factory` / `PooledFactory`** | A `GameObject` for the scope is created as a child of the parent scope's `GameObject` | The Mold's body is placed **under the Spawner's `Transform`** | The scope the Spawner belongs to (the Root for a Spawner placed directly in the scene) |

For a created Mold, the `GameObject` for the scope and the body of the Mold are separate `GameObject`s, but they are created, shown, ended, and returned to the pool together as one pair, so you can treat them as one instance. Because the Spawner is a component of the parent instance, **the body of a child Mold appears inside the parent Mold's hierarchy.**

---

## 2. Choosing Between a `Mold` and a Regular Prefab

A **`Mold`** is a Prefab for "making many objects of the same kind, changing only the parameters."

### Example: Basketballs and Soccer Balls

Suppose you want to spawn many kinds of balls in a ball game: basketballs, soccer balls, tennis balls, and so on.

- **The conventional way**: you make `BasketBall.prefab`, `SoccerBall.prefab`, and `TennisBall.prefab`, one per kind. They all share the same structure ("a sphere, a `Rigidbody`, a `Collider`, an appearance, and a behavior script"), so every time you add a component you have to fix all the Prefabs.
- **The SPELs-DIecast way**: you save just **one Prefab (a Mold)** called "ball" as `Ball.prefab`. What differs from ball to ball (texture, bounciness, mass, and so on) is managed as **arguments passed at creation**.

```csharp
using System;
using UnityEngine;

// The parameters for one ball. The kind of ball is expressed only by the difference in these values.
[Serializable]
public struct BallSpec
{
    public Texture2D Texture;
    public float Bounciness;
    public float Mass;
}
```

```csharp
using DIecast.Prefabs;
using DIecast.Scopes;

// The scope type of Ball.prefab. It declares the type of argument it receives.
[MoldArgument(typeof(BallSpec))]
public sealed class BallLifetime : LifetimeObject
{
    protected override void Install(ContainerInstaller installer) { }

    protected override void Register(ComponentRegister register)
    {
        register.ComponentInChild<BallSetup>();
    }
}
```

```csharp
using DIecast.Lifetimes;
using DIecast.Scopes;
using UnityEngine;

// Applies the received BallSpec to the ball's appearance and physics.
public sealed class BallSetup : MonoBehaviour, IViewUpdater
{
    [SerializeField] Renderer ballRenderer;
    [SerializeField] Rigidbody body;
    [SerializeField] Collider ballCollider;

    BallSpec spec;

    public void Injection(InjectableResolver resolver)
    {
        resolver.Inject(out spec);
    }

    public void UpdateView(ViewContext context)
    {
        ballRenderer.material.mainTexture = spec.Texture;
        ballCollider.material.bounciness = spec.Bounciness;
        body.mass = spec.Mass;
    }
}
```

```csharp
using System;
using DIecast.Prefabs;
using UnityEngine;

public sealed class BallSpawner : MonoBehaviour, ILifetimeSpawner
{
    [SerializeField] BallSpec basketball;
    [SerializeField] BallSpec soccerBall;

    [Mold("Sports/Ball")] PooledFactory<Action<BallSpec>> ballPool;

    public void SpawnConfigure(SpawnerBuilder builder)
    {
        builder.Register().Inject(out ballPool, maxRetained: 16);
    }

    public void ThrowBasketball() => ballPool.Spawn(basketball);
    public void KickSoccerBall() => ballPool.Spawn(soccerBall);
}
```

To add a kind of ball, you only add one more set of `BallSpec` values. To change the structure of the ball (adding a component, for example), you fix just one `Ball.prefab`, and the change applies to every kind. Each spawned ball has its own independent DI scope and event channels, so balls do not mix up each other's state.

::: tip Once you are comfortable: we recommend making the parameters a ScriptableObject
Here, to keep the mechanism easy to follow, the parameters are a `[Serializable]` `struct` (`BallSpec`) entered directly in the Spawner's Inspector. Once you are comfortable, we recommend making the parameters a **`ScriptableObject`** (an asset) and passing a reference to it to `Spawn`.

- You can make one asset per kind of ball, such as "Basketball" and "Soccer ball", so you can tune the numbers in the Inspector without touching code.
- The same values can be referenced from several places, and it can be used as-is for the arguments (Inspector input) of a placed Mold.
- What is passed is a reference to a shared asset, so do not modify it at run time; treat it as read-only.
- **Keep values that change at run time (remaining durability, current speed, and so on) out of the asset, and hold them in separate run-time data (a per-instance field or a state class).** Modifying the asset affects every instance that uses it (and in the Editor, the modified values can even remain after Play ends). Put only initial and configuration values in the asset, and copy them into per-instance run-time data in `Injection` or `UpdateView`.

```csharp
using UnityEngine;

[CreateAssetMenu(menuName = "Sports/Ball Spec")]
public sealed class BallSpecAsset : ScriptableObject
{
    public Texture2D Texture;
    public float Bounciness;
    public float Mass;
}
```

Just replace the argument type with `BallSpecAsset`, as in `[MoldArgument(typeof(BallSpecAsset))]` and `PooledFactory<Action<BallSpecAsset>>`; everything else stays the same.
:::

### Choosing Between a Mold and a Regular Prefab

A Prefab placed in the Mold folder (default `Assets/DIecastMolds`) gets a `MoldMetadata` on its root and holds the scope type, the argument types (0 to 3 `[MoldArgument]`s), and the list of components. The `Ball.prefab` above is one. On the other hand, "a group of visuals that needs no arguments or DI scope of its own," such as a ball's round shadow or a decoration, can stay a regular Prefab.

| Aspect | Regular Unity Prefab (outside the Mold folder) | `Mold` (inside the Mold folder) |
|---|---|---|
| **When to use it** | A group of visuals or components that needs no DI scope or arguments of its own, such as a button or a decoration | A unit that should have its own independent DI scope, typed creation arguments, pool reuse, and an end procedure (the "ball" in the example above) |
| **Nesting Prefabs** | **Allowed** (can be placed freely as a sub-Prefab of a component) | Nesting another `Mold` inside is **prohibited** (it causes an error). Create other Molds by placing them in a scene or with a `Factory` |
| **How to create or place it** | The usual Unity ways | A `Factory` / `PooledFactory` with `[Mold("logical path")]`, or direct placement in a scene |
| **Metadata** | None | `MoldMetadata` is attached to the root automatically |

::: tip Make Factory arguments serializable types where possible
When you place a `Mold` directly in a scene, its arguments are entered in the Inspector, so it cannot be placed unless the arguments are types Unity can serialize. A Mold created only through `Factory` / `PooledFactory` has no such restriction, but **if you make the argument type a `[Serializable]` `struct` / `class` (like `BallSpec` above)**, you can still use it if you later want to place it in a scene. See [Prefabs, Molds & Preview](/en/prefabs-and-molds#serializable-arguments) for details.
:::

---

## 3. Subscription Lifetime: Just Remember `AddTo(context.Lifetime)`

An instance's scope (`LifetimeObject`) holds the DI container and the list of the instance's components. You can tie the lifetime of a subscription (R3's `Subscribe`) to the instance's usage lifetime **just by adding `.AddTo(context.Lifetime)` inside the `Subscribe` method**.

- A subscription is active only while the instance is in use (active).
- When the instance ends and is hidden (returns to the pool), every subscription registered with `AddTo` is released automatically.
- When the instance is reused from the pool, `Subscribe` is called again as the subscription for the new usage lifetime.

```csharp
public void Subscribe(SubscriptionContext context)
{
    greetEvents.Subscribe(greet => Debug.Log(greet.Message)).AddTo(context.Lifetime);
}
```

### The Flow When an Instance Is Reused from the Pool (Two Features at a Time)

An instance made with `PooledFactory` returns to the pool when it is finished and is reused by the next `Spawn`. During this, several features work together. Looking at all of the interaction at once is complicated, so it is explained in pairs of closely related features.

#### 1. Spawner and Instance: Spawning and Returning

The instance itself (the `GameObject` and the DI container) stays in the pool and is reused.

```mermaid
sequenceDiagram
    participant Spawner as Spawner (PooledFactory)
    participant Unit as Instance (scope + Mold)

    Spawner->>Unit: 1st Spawn (pool is empty)
    Note over Unit: Created new (Instantiate and Build)
    Unit-->>Spawner: Use starts
    Unit->>Spawner: Receives EndRequest and returns to the pool
    Spawner->>Unit: 2nd Spawn (a waiting instance is in the pool)
    Note over Unit: Reused as it is, not recreated
```

#### 2. Instance and Usage Lifetime: The Instance Stays the Same and Only the Usage Lifetime Is Swapped

The "usage lifetime" is the period of one use, from `Spawn` to the end. The lifetime of subscriptions is tied to this usage lifetime (`context.Lifetime`).

```mermaid
sequenceDiagram
    participant Unit as Instance (not recreated)
    participant Period as Usage lifetime (context.Lifetime)

    Unit->>Period: 1st use: create usage lifetime 1
    Note over Period: Subscriptions are active only during usage lifetime 1
    Unit->>Period: End: dispose usage lifetime 1
    Unit->>Period: 2nd use: create usage lifetime 2 as a separate one
    Note over Period: No subscriptions from the previous use remain
```

#### 3. Component and Usage Lifetime: Registering and Releasing Subscriptions Together

Subscriptions registered with `AddTo(context.Lifetime)` are released together when the usage lifetime is disposed.

```mermaid
sequenceDiagram
    participant Part as Component (MonoBehaviour)
    participant Period as Usage lifetime

    Part->>Period: Register a subscription with AddTo inside Subscribe
    Note over Part,Period: While in use, events reach the component
    Period->>Part: At the end, release the registered subscriptions in registration order
    Note over Part,Period: On the next use, register again with the new usage lifetime
```

#### 4. Spawner and Component: New Arguments Are Injected on Every Use

Even if the instance is the same, the arguments passed to `Spawn` are swapped on each use.

```mermaid
sequenceDiagram
    participant Spawner as Spawner
    participant Part as Component (Injection)

    Spawner->>Part: Spawn(argument A)
    Note over Part: Receives argument A in Injection
    Spawner->>Part: (after the return) Spawn(argument B)
    Note over Part: Injection is called again and receives argument B
```

#### The Order of Cleanup at the End

When you request an end (`hub.End.OnNext(new EndRequest())`), things proceed in this order:

1. End the child instances first.
2. Dispose the usage lifetime and release the subscriptions registered with `AddTo`.
3. Call `Release()` in reverse order of registration.
4. Hide the instance.
5. Close that use's `LifecycleEventHub` and clear the references to the arguments.
6. Return to the pool (or be destroyed if the number of waiting instances has reached the limit).

::: danger Iron rules to prevent reuse bugs
1. **Always receive variable creation arguments in `Injection(InjectableResolver)` on every use**: if you cache the first arguments in a `Singleton` constructor inside the fixed DI container, stale arguments remain on the second use.
2. **Always register R3 subscriptions with `.AddTo(context.Lifetime)`**: if you tie them to the `GameObject`'s destruction lifetime (`destroyCancellationToken` and so on), the `GameObject` is not `Destroy`ed when it returns to the pool, so the subscriptions are not released and you get double subscriptions on the next use.
:::

---

## 4. Automatic Mold Collection and Pre-Serialization

SPELs-DIecast has the Editor collect the Molds used in your game automatically and serialize them in advance.

- **What is collected**: the Molds placed in scenes, the Molds named with `[Mold("...")]`, and the Molds found by following references between Molds.
- **What is saved**: each Mold's component list, the mapping between Factory fields and Prefabs, and the catalog of Molds reachable from the scene. It is updated automatically when Play starts and before builds.
- **What you do**: just put Molds in the designated folder and write `[Mold("...")]` in your code.

As a side note, a Mold that is referenced from no scene and no other Mold is treated as a test Mold not used in the game, and it is not listed in the catalog and not included in the build.

For the detailed behavior of pre-baking and validation and how to handle errors, see **[Diagnostics & Guards](/en/diagnostics)**.
