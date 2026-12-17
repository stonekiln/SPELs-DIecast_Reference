---
title: Legacy (Information Before 1.0.0)
description: Migration information from before the stable release 1.0.0 (0.x). The API rewrite table for 0.4.x and earlier, and things to check for 0.3.0 to 0.6.1.
---

# Legacy (Information Before 1.0.0)

The stable release is **`1.0.0`**. This page collects information you need only when updating from an earlier version (`0.x`). If you are newly adopting `1.0.0` or later, you do not need to read it.

The full change history up to 0.x is in the [CHANGELOG.md at the 0.6.1 tag](https://github.com/stonekiln/SPELs-DIecast/blob/0.6.1/Packages/com.stonekiln.spels-diecast/CHANGELOG.md).

---

## 1. What to Check by 0.x Version

| Version | What to check or migrate | Storage format / regeneration |
|---|---|---|
| **`0.6.0` to `0.6.1`** | A ban on nesting a `Mold` inside a Prefab (`0.6.0`), and validation of non-serializable arguments at placement (`0.6.1`). Move sub-Prefabs outside `PrefabRoot`. | `5` |
| **`0.4.x` → `0.5.0`** | After rewriting the API as in §2 below, run **Rebuild open scenes**. | `5` (**regeneration required**) |
| **`0.3.0` to `0.3.1`** | Moved the scope type into `MoldMetadata` (`0.3.0`), and changed the default folder to `Assets/DIecastMolds` (`0.3.1`). | `4` → `5` (**regeneration required**) |

---

## 2. API Rewrite Table for `0.4.x` and Earlier → `0.5.0+` (`1.x`)

| Item | Old API (removed) | Current API (`0.5.0+` / `1.1+`) |
|---|---|---|
| Factory with no return value | `ActionFactory` / `ActionFactory<T1..T3>` | `Factory<Action>` / `Factory<Action<T1..T3>>` |
| Factory with a return value | `Factory<TResult>` / `Factory<T1..T3, TResult>` | `Factory<Func<TResult>>` / `Factory<Func<T1..T3, TResult>>` |
| Pooled-reuse Factory | `Factory<...>` + `builder.RegisterPooled(n).Inject(out f)` | `PooledFactory<TDelegate>` + `builder.Register().Inject(out f, maxRetained: n)` |
| Specifying the scope type | `builder.Register<TScope>()` | Choose it in the Prefab's `MoldMetadata`, and in code only `builder.Register()` |
| Request to end use | `ReleaseRequest` / `hub.Release` | `EndRequest` / `hub.End` |
