---
title: AI Tools (AI Development Support)
description: Features that let tools without a screen, such as AI agents, read, create and check Molds. JSON export, a Mold list in your instruction file, bundled templates and headless execution.
---

# AI Tools (AI Development Support)

These features let tools that cannot see the Unity screen, such as AI coding agents, read, create and check `Mold`s. No extra package is needed. SPELs-DIecast does not talk to any AI service. It only writes files and offers Editor APIs, so any agent can use them.

::: info Default state and scope of verification
- The AI output is **off by default**. While it is off, no output files are written and nothing is checked on save.
- How much faster or more accurate these features make an AI agent **has not been measured**.
:::

## 1. What you can do {#overview}

Rows marked "Yes" under "Needs enabling" work only when [`ai.enabled`](#enable) is on.

| Goal | Use | Needs enabling | Version |
|---|---|---|---|
| Inspect contents without reading prefab YAML | [Export AI description](#description) | Yes | `1.2.0+` |
| Keep a `Mold` list in your instruction file | [Update AI context file](#context-file) | Yes | `1.4.0+` |
| Put the docs and an instruction template in the project | [Export AI docs](#docs) | Yes | `1.2.0+` |
| Learn about broken references right after saving | [Check on save](#validate) | Yes | `1.2.0+` |
| Check the whole project | [Validate Molds](#validate) | No | `1.2.0+` |
| Create and change `Mold`s from code | [`MoldAuthoring`](#authoring) | No | `1.4.0+` |
| Read the running state as text | [`LifetimeStatistics`](#runtime) | No | `1.4.0+` |

## 2. Turn it on {#enable}

In **Edit > Project Settings > SPELs-DIecast**, turn on **Enable** under **AI support**. Without the Editor UI, write it in `ProjectSettings/SPELs-DIecast.json`.

```json
{
  "ai.enabled": true,
  "ai.exportOnBake": true,
  "ai.contextFile": "AGENTS.md"
}
```

| Key | UI field | Default | Meaning |
|---|---|---|---|
| `ai.enabled` | Enable | `false` | Turns on the AI output and the check on save |
| `ai.exportOnBake` | Export on every rebuild | `false` | Also updates the export on every pre-bake (**Rebuild open scenes**, entering Play and so on). Player builds do not export |
| `ai.outputRoot` | Output folder | `<generatedRoot>/ai` | Where the export goes. `generatedRoot` defaults to `Assets/SPELs-DIecast/Generated` |
| `ai.contextFile` | Context file | None | The instruction file that receives the `Mold` list (path relative to the project root) |

## 3. Export Mold and scene contents {#description}

**SPELs-DIecast > Export AI description** (`MoldBatch.Export` without the Editor UI) writes the following JSON.

```
<ai.outputRoot>/
  index.json                 the list
  molds/<Mold path>.json     contents of one Mold
  scenes/<scene path>.json   contents of a scene with placed Molds
```

`index.json` stays small, so a reader opens only the `Mold` files it needs.

```json
{
  "schemaVersion": 1,
  "kind": "index",
  "packageVersion": "1.5.0",
  "prefabRoot": "Assets/DIecastMolds",
  "generatedRoot": "Assets/SPELs-DIecast/Generated",
  "molds": [
    { "path": "UI/Popup", "scopeType": "Game.PopupLifetime", "arguments": [], "file": "molds/UI/Popup.json" }
  ],
  "scenes": [
    { "path": "Assets/Scenes/Main.unity", "file": "scenes/Scenes/Main.json" }
  ]
}
```

| File | Contents |
|---|---|
| `molds/*.json` | Asset path and GUID, whether it is pre-baked, scope type, argument types, `Factory` fields and the `Mold` each one spawns, event ports in use, hierarchy, components and saved values |
| `scenes/*.json` | Position, parent, unassigned arguments and contents of each placed `Mold`, plus the `Factory` fields of scene components |

Read the values as follows.

- A reference field distinguishes empty (`"reference": "none"`), target deleted (`"missing"`), asset (`"asset"`) and inside the same hierarchy (`"scene"`).
- **Strings are reported by length only, without their contents.** Numbers, booleans, enums, vectors and the like are written as they are.
- Long arrays stop after the first 16 items and nesting stops at 4 levels, and the output shows that something was omitted.
- No timestamps are written. Use `sourceHash` to see whether the source asset has changed.
- The file of a `Mold` that no longer exists is deleted on the next export. Only files listed in `index.json` are deleted.

::: warning Before you pass the output to an external AI service
Asset paths, object and type names, numbers and so on are included. Check that nothing you may not share is in it.
:::

## 4. Write the Mold list into your instruction file {#context-file}

Set `ai.contextFile` to a file such as `AGENTS.md`, and add these two lines where you want the list.

```
<!-- spels:begin -->
<!-- spels:end -->
```

SPELs-DIecast rewrites **only what is between** these two lines. It does not write to a file without them or to a missing file. The block holds the `Mold` folder, the check command, a note to use `MoldAuthoring`, and a table with the scope type and arguments of each `Mold`. If the list would exceed 200 lines, it points to `index.json` instead of the table.

It is updated by **SPELs-DIecast > Update AI context file**, by `MoldBatch.Export`, and on every pre-bake.

## 5. Put the docs and an instruction template in the project {#docs}

**SPELs-DIecast > Export AI docs** copies the documents bundled in the package to `<ai.outputRoot>/docs`. The package itself lives under `Library` at a path that changes with each version, so this gives your instruction file a fixed place to refer to.

| Destination | Contents |
|---|---|
| `docs/ja` and `docs/en` | A summary of the contract (`Contract.md`: the order of one use, common mistakes, API signatures), authoring and testing (`Authoring.md`) and more |
| `docs/ai/AGENTS.template.md` | Text to paste into your instruction file (`AGENTS.md`, `CLAUDE.md` and so on). Paths are replaced with this project's settings |
| `docs/ai/llms.txt` | Links to the documents |

To hand over this whole reference site as a single text, use [llms-full.txt](https://stonekiln.github.io/SPELs-DIecast_Reference/llms-full.txt) (Japanese only).

## 6. Check the project {#validate}

**SPELs-DIecast > Validate Molds** checks all `Mold`s and the scenes in the build without changing anything. Without the Editor UI, run it like this.

```
Unity -batchmode -nographics -projectPath . -executeMethod DIecast.Editor.MoldBatch.Validate -spelsReport Logs/spels.json
```

The exit code is 0 (no errors), 2 (the check found errors) or 3 (the check itself failed). The method quits Unity itself, so do not add `-quit`. Unity cannot start a second instance for a project that is open in the Editor, so close it first.

Each finding in the `-spelsReport` JSON has `id`, `severity`, `asset`, `component`, `message`, `next` (what to do next) and `url` (the explanation page). An agent can follow `next` and run the check again.

While `ai.enabled` is on, saving a prefab or a scene also checks just the saved assets and logs errors to the Console.

::: warning What the check does not find
A component missing from a hand-written `Register` is not found statically. It shows up at run time as [`SPELS0025`](/en/errors#spels0025) or [`SPELS0111`](/en/errors#spels0111).
:::

## 7. Create Molds from code {#authoring}

With `DIecast.Editor.MoldAuthoring` you add components, set references and pre-bake in a single save, without writing prefab YAML. `Plan` returns the changes that would happen and the reasons it would stop, without saving anything. See [Create Molds from code](/en/prefabs-and-molds#authoring). The helpers for spawning in tests are described in [Spawn in tests](/en/prefabs-and-molds#testing).

## 8. Read the running state {#runtime}

`DIecast.Lifetimes.LifetimeStatistics.Describe()` returns the current scope tree, states, and active and idle counts of the pools as a string. `DescribeJson()` returns the same as JSON. Write it to test output or a log to check the state without a screen. It counts only in the Editor and Development Builds, and keeps no event history.

```csharp
Debug.Log(LifetimeStatistics.Describe());
```

## 9. An example workflow for an agent {#workflow}

1. Turn on **AI support**, and set **Export on every rebuild** and **Context file**.
2. Run **Export AI docs** and paste `docs/ai/AGENTS.template.md` into your instruction file. Add `<!-- spels:begin -->` and `<!-- spels:end -->` to it.
3. The agent finds a `Mold` in `index.json` and reads only the `molds/*.json` it needs.
4. It changes `Mold`s with `MoldAuthoring`.
5. It runs `MoldBatch.Validate` and, if the exit code is 2, fixes what `next` says.
