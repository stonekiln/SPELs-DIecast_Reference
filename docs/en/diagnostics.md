---
title: Diagnostics & Guards (Pre-Baking, Static Validation, and Handling Errors)
description: Error handling by symptom, validation at placement time, the ban on nesting Molds inside a Prefab, Play/Build guards, and a reverse-lookup list of error messages.
---

# Diagnostics & Guards (Pre-Baking, Static Validation, and Handling Errors)

SPELs-DIecast detects missing settings and argument type mismatches before running, and stops with a Console message or a build error.

---

## Look Up by Symptom (Check Here First)

| What is happening now | Where to look first |
|---|---|
| **A red error appeared in the Console after I placed a Mold in a scene** | [§3 Validation when placing in a scene](#placed-mold-check) / [§5-C Placed Mold errors](#error-placed) |
| **I pressed Play and it was canceled** | Search the error's ID (`SPELS…`) in the Console in [§5 Error reverse lookup](#error-reference) and the [Error Reference](/en/errors) (a disabled `Reload Scene` or unfilled arguments are common causes) |
| **The Player build was aborted** | Re-save the scene with **SPELs-DIecast > Rebuild open scenes**, then check [§5-D Build errors](#error-build) |
| **A nesting error appeared when I saved a Prefab** | [§2 No nesting a Mold inside a Prefab](#nested-mold) |

---

## 1. When and Where Validation Runs

Validation is not one linear flow; it runs at each of the following four moments.

```mermaid
flowchart TB
    A["After placing or editing in a scene\n(after 0.3 s or more of stillness)\nReports non-serializable arguments"]
    B["On Prefab save or recompile\nMoldMetadata update and nesting check"]
    C["Right before Play starts\nReload Scene check + automatic Rebuild\n(Play is canceled on a violation)"]
    D["On Player build\nCheck of all target scenes + EventHub validation + link.xml\n(the build is aborted on a violation)"]

    A -.-> C
    B --> C
    C --> D
```

| Timing | What is validated or generated | Behavior on a violation |
|---|---|---|
| **Placing in a scene, changing the hierarchy, Undo/Redo, opening a scene, after compiling** | Checks the placed `Mold`s of the open scenes for non-serializable `[MoldArgument]` types or invalid declarations, **after at least 0.3 s of stillness since the last change** (waits during play, compile, and bake). | Outputs a `Debug.LogError` (click it to select the object; identical repeats are suppressed until fixed). |
| **On Prefab save, move, delete, or recompile** | Updates the `MoldMetadata` under `PrefabRoot`, and checks the ban on nested `Mold`s, the Factory contract, `[MoldArgument]`, and `ViewBinding`. | Outputs an exception to the Console. |
| **The manual menu (Rebuild open scenes)** | Regenerates and saves the reachable catalogs and `Scene Data` for all `Mold` Prefabs and the open saved scenes. | Aborts with an exception. |
| **Right before Play starts** | Checks that `Disable Scene Reload` is not enabled, and runs the equivalent of `Rebuild open scenes` automatically. | **Automatically cancels the Play transition** and shows an error. |
| **On Player build** | Runs the full catalog of the scenes to build, the check of placed `Mold`s, the `[EventHub]` validation, and the generation of `link.xml` for IL2CPP. | **Aborts the build with a `BuildFailedException`**. |

::: tip If you use a custom build script
If you build scenes other than `EditorBuildSettings.scenes` directly with `BuildPipeline.BuildPlayer(BuildPlayerOptions)`, call **`MoldAuthoring.PrepareBuild(options.scenes)`** (`1.5.0+`; `MoldBaker.PrepareBuild` before that) right before.
:::

---

## 2. No Nesting a `Mold` Inside a Prefab {#nested-mold}

**If you place another `Mold` (a Prefab whose source asset is also under `PrefabRoot`) as a nested Prefab inside a `Mold` (a Prefab under `PrefabRoot`), it stops with a `BuildFailedException`.**

One `Mold` is the unit of "a single `LifetimeObject` scope." If you nest another `Mold` inside a Prefab, the child's scope and argument contract are not built and are flattened into the parent scope, so this is prohibited.

| Configuration pattern | Verdict | Reason and alternative |
|---|---|---|
| Put **a regular Prefab outside `PrefabRoot`** (a shared button, a decorative part, and so on) inside a `Mold` Prefab | **Allowed** | A regular Prefab is merged in as a component hierarchy that has no scope of its own. |
| A `Mold` under `PrefabRoot` sits inside a regular Prefab that is itself nested | **Prohibited (error)** | It is detected even through an intermediate Prefab if the source asset is under `PrefabRoot`. |
| The `Mold` root itself is a **Prefab Variant** of another `Mold` | **Allowed** | It is treated as a scope derivation of the root alone. |
| **On the scene hierarchy**, placing another independent `Mold` as a child of a placed parent `Mold` | **Allowed** | They start as independent parent and child DI scopes on the scene. |

**How to fix it**: if it is a sub-Prefab for shared appearance or parts, move it, with its `.meta`, outside `PrefabRoot` (default `Assets/DIecastMolds`). If you want it to have an independent scope, take it out of the Prefab nesting and line it up as parent and child in the scene, or create it from the parent with `Factory` / `PooledFactory`.

---

## 3. Validation of Non-Serializable Arguments When Placing in a Scene {#placed-mold-check}

For a `Mold` created from code through `Factory` / `PooledFactory`, you can specify in `[MoldArgument]` types that the Unity Inspector cannot serialize, such as interfaces and ordinary C# `record`s and classes. Such a `Mold` cannot have its arguments entered and saved in the Inspector, so it cannot be used for direct placement in a scene.

- After you place or edit it in a scene, and **after at least 0.3 s of stillness since the last change** (it waits during play, compile, and bake), it is validated automatically, and if it contains non-serializable arguments an error appears in the Console.
- Clicking the error line in the Console selects the object. On the `MoldMetadata` Inspector side too, a scene instance shows the error, and a Prefab asset in the Project shows the notice "Factory only (cannot be placed in a scene)".
- In work-in-progress states such as "scope type not selected" or "serializable arguments not entered," no Console error is shown at placement time, and they are checked by the guard before Play / build.

---

## 4. List of Editor Menus and Project Settings

| Menu / settings path | Role |
|---|---|
| **SPELs-DIecast > Rebuild open scenes** | Regenerates and saves, all at once, all `Mold` Prefabs and the `PrefabCatalog` and `MoldSceneBootstrap` of the currently open saved scenes (Edit mode only). |
| **SPELs-DIecast > Validate Molds** (`1.2.0+`) | Checks all `Mold`s and the scenes in the build without changing anything. Reports missing references ([`SPELS0112`](/en/errors#spels0112)) and errors in registered types. |
| **SPELs-DIecast > Export AI description / Export AI docs** (`1.2.0+`, only with `ai.enabled`) | Writes the contents of `Mold`s and scenes, and the bundled documents with the template for AI agents. See [AI Tools](/en/ai-tools). |
| **SPELs-DIecast > Mold catalog** | Opens `MoldCatalogWindow`: the list and state of every `Mold`, creating, checking, rebuilding and script generation, the catalog of each scene, and, in Play Mode, the scope tree and pool counts (`1.4.0+`). |
| **SPELs-DIecast > Use the root as the scope in all Molds** (`1.4.0+`) | Turns on [Use root as scope](/en/prefabs-and-molds#root-scope) for every `Mold`. |
| **Assets > Create > SPELs-DIecast > Mold** (`1.4.0+`) | Creates an empty `Mold`. |
| **SPELs-DIecast > Preview > Show placed Molds in open scenes** | Overlays temporary preview copies, which are not saved, on all the enabled `Mold`s placed in the open scenes. |
| **SPELs-DIecast > Preview > Hide all previews** | Discards all the preview copies being shown and returns to the original display. |
| **Assets > SPELs-DIecast > Generate Input Events** | Generates the event `record`s, the Bridge, and the scope type from the selected `.inputactions` asset (only when `DIECAST_INPUT_SYSTEM` is enabled). |
| **Create > SPELs-DIecast > Input Map Priority** | Creates a new priority list of Action Maps (an `InputMapPriority` asset) (only when `DIECAST_INPUT_SYSTEM` is enabled). |
| **Edit > Project Settings > SPELs-DIecast** | Changes the `Mold` folder (`prefabRoot`, default `Assets/DIecastMolds`), confirms creating the folder, changes the generated folder (`generatedRoot`, `1.2.0+`, default `Assets/SPELs-DIecast/Generated`; existing catalogs are moved with their GUIDs), and sets up AI output. Since `1.4.0+`, also the default folder and namespace of generated scripts, and the **Context file** (such as `AGENTS.md`) that receives the list of Molds between `<!-- spels:begin -->` and `<!-- spels:end -->`. |

### Headless runs (`1.2.0+`) {#headless}

```
Unity -batchmode -nographics -projectPath . -executeMethod DIecast.Editor.MoldBatch.Validate -spelsReport Logs/spels.json
```

`MoldBatch.Rebuild` bakes all `Mold`s and the scenes in the build, `Validate` checks them (`-spelsReport` writes JSON), and `Export` writes the AI output. Exit codes are 0 (success), 2 (the check found errors) and 3 (exception). The methods exit by themselves, so do not add `-quit`. Each finding in the JSON has an `id`, a `next` (what to do) and a `url`. The check does not statically find a component that you forgot in `Register`.

---

## 5. Error Messages and How to Handle Them {#error-reference}

Exceptions and Console warnings and errors appear as an **English message** with an **ID** such as `SPELS0007` and the URL of an explanation page (from 1.1.2; the text is English only). For each ID, the conditions under which it occurs, its causes, how to fix it, and common examples are in the **[Error Reference](/en/errors)**. If you search for the Console's ID, you land on the matching explanation. Below are entry points by situation.

::: tip If you are coming from a message in 1.1.1 or earlier (Japanese)
The Japanese text of the old versions has been replaced by IDs as follows. If you had tests or log monitoring that matched on a phrase with `Contains`, change them to look for the ID (for example `SPELS0058`).
:::

### A. Errors About Spawner, `Factory`, and `[Mold]` Declarations

- [`SPELS0059`](/en/errors#spels0059) `[Mold]` is on a field that is not a Factory
- [`SPELS0062`](/en/errors#spels0062) A Factory field has no `[Mold]`
- [`SPELS0060`](/en/errors#spels0060) The owning component does not have `ILifetimeSpawner`
- [`SPELS0061`](/en/errors#spels0061) The Factory is `static` / `readonly`
- [`SPELS0063`](/en/errors#spels0063) The Factory's type is unsupported
- [`SPELS0064`](/en/errors#spels0064) The Factory's type argument is not `Action` / `Func` (0 to 3 arguments)
- [`SPELS0033`](/en/errors#spels0033) There are several arguments of the same type
- [`SPELS0032`](/en/errors#spels0032) A type managed by SPELs-DIecast was used as an argument
- [`SPELS0065`](/en/errors#spels0065) A base class's Factory field is hidden by one of the same name
- [`SPELS0041`](/en/errors#spels0041) The format of the Mold path (extension, a leading `/`, and so on)
- [`SPELS0066`](/en/errors#spels0066) There is no Prefab for the path
- [`SPELS0004`](/en/errors#spels0004) The scope type is not set
- [`SPELS0005`](/en/errors#spels0005) The scope type cannot be found (renamed or deleted)
- [`SPELS0006`](/en/errors#spels0006) The scope type is a type that cannot be created
- [`SPELS0067`](/en/errors#spels0067) `[MoldArgument]` and the Factory arguments do not match
- [`SPELS0007`](/en/errors#spels0007) There are several Factories of the same type and `Inject` does not specify which

### B. Errors About the `Mold` Prefab Structure and View

- [`SPELS0071`](/en/errors#spels0071) A Mold is nested inside another Mold as a nested Prefab
- [`SPELS0072`](/en/errors#spels0072) A `LifetimeObject` was placed directly inside a Mold
- [`SPELS0027`](/en/errors#spels0027) `IViewBindable` and `IViewUpdatable` are implemented together
- [`SPELS0090`](/en/errors#spels0090) The input type of `ViewBinding` cannot be serialized by the Inspector
- [`SPELS0068`](/en/errors#spels0068) Mold paths that differ only in letter case
- [`SPELS0070`](/en/errors#spels0070) There is a Missing Script

### C. Errors About Molds Placed Directly in a Scene {#error-placed}

- [`SPELS0058`](/en/errors#spels0058) A Mold with non-serializable arguments was placed in a scene
- [`SPELS0010`](/en/errors#spels0010) The source Prefab of a placed Mold has no `MoldMetadata`
- [`SPELS0012`](/en/errors#spels0012) The arguments of a placed Mold are not entered
- [`SPELS0011`](/en/errors#spels0011) The argument slots of a placed Mold do not match the declaration
- [`SPELS0075`](/en/errors#spels0075) A component was added to a placed Mold on the scene side

### D. Errors About Play Mode, Player Builds, and Global Settings {#error-build}

- [`SPELS0081`](/en/errors#spels0081) Reload Scene is disabled
- [`SPELS0098`](/en/errors#spels0098) A Player that is not a Development Build was built with VContainer diagnostics on (warning)
- [`SPELS0069`](/en/errors#spels0069) SPELs' Root is set in `VContainerSettings`
- [`SPELS0074`](/en/errors#spels0074) The scene is unsaved
- [`SPELS0080`](/en/errors#spels0080) The scene and the catalog do not match
- [`SPELS0001`](/en/errors#spels0001) The Mold's pre-baked information is missing or stale
- [`SPELS0079`](/en/errors#spels0079) `MoldAuthoring.PrepareBuild` was not called (a custom build)
- [`SPELS0076`](/en/errors#spels0076) The scene hierarchy during the build differs from the saved one
- [`SPELS0082`](/en/errors#spels0082) The preservation settings for `[EventHub]` cannot be generated (see `SPELS0048` to `SPELS0055`)
