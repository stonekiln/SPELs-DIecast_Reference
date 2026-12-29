---
title: Error Reference (Explanations of the Exception Messages)
description: The conditions, causes, fixes, and common examples for SPELs-DIecast's exceptions and Console messages (SPELS0001 and up).
---

# Error Reference (Explanations of the Exception Messages)

SPELs-DIecast's exceptions and Console warnings and errors appear as an **English message** with an **ID** such as `SPELS0007` and the URL of this page. This page explains each ID.

```text
SPELS0004: Foo: The Mold's scope type is not set. Set it in the MoldMetadata Inspector. (https://stonekiln.github.io/SPELs-DIecast_Reference/errors#spels0004)
```

- **Look up by ID.** Searching for the ID (`SPELS0004`) with this page's search or your browser's search is more reliable than searching for the Console's sentence as it is. The `{...}` parts of a message are replaced by the names and values of the situation.
- **IDs do not change.** Once an ID is published, its number and meaning are kept, and a retired number is never reused. Several places with the same cause use the same ID (the wording differs a little to fit the situation).
- **The structure of each ID.** Every entry has the same four items: "Conditions", "Cause", "How to fix", and "Common example".
- Among the guidance in the Editor's Inspector (HelpBox), the messages whose cause corresponds to an ID carry the same ID. Other wording in Inspectors, settings screens, and menus is English only and has no ID.
- If you have tests or log monitoring that match on a message's text with `Contains`, change them from the old Japanese phrases to look for the ID (for example `SPELS0058`) (a 1.1.2 change).

::: tip The primary source of the list
The table that assigns IDs (including the management of retired numbers) is in the development record `docs/spels-error-ids.md` (in AIWorkSpace). This page is the explanation for users.
:::

## Table of Contents

- **Mold pre-baking and scope types**: [SPELS0001](#spels0001), [SPELS0002](#spels0002), [SPELS0003](#spels0003), [SPELS0004](#spels0004), [SPELS0005](#spels0005), [SPELS0006](#spels0006), [SPELS0007](#spels0007), [SPELS0008](#spels0008), [SPELS0009](#spels0009), [SPELS0010](#spels0010), [SPELS0011](#spels0011), [SPELS0012](#spels0012), [SPELS0013](#spels0013)
- **Spawn, pooling, and Lifetime**: [SPELS0014](#spels0014), [SPELS0015](#spels0015), [SPELS0016](#spels0016), [SPELS0017](#spels0017), [SPELS0018](#spels0018), [SPELS0019](#spels0019), [SPELS0020](#spels0020), [SPELS0021](#spels0021), [SPELS0022](#spels0022), [SPELS0023](#spels0023), [SPELS0024](#spels0024), [SPELS0025](#spels0025), [SPELS0026](#spels0026), [SPELS0027](#spels0027), [SPELS0028](#spels0028), [SPELS0029](#spels0029), [SPELS0030](#spels0030), [SPELS0031](#spels0031), [SPELS0032](#spels0032), [SPELS0033](#spels0033), [SPELS0034](#spels0034), [SPELS0035](#spels0035), [SPELS0036](#spels0036)
- **Mold paths and the catalog**: [SPELS0037](#spels0037), [SPELS0038](#spels0038), [SPELS0039](#spels0039), [SPELS0040](#spels0040), [SPELS0041](#spels0041), [SPELS0042](#spels0042), [SPELS0043](#spels0043), [SPELS0044](#spels0044), [SPELS0045](#spels0045)
- **EventHub and Lifetime registration**: [SPELS0046](#spels0046), [SPELS0047](#spels0047), [SPELS0048](#spels0048), [SPELS0049](#spels0049), [SPELS0050](#spels0050), [SPELS0051](#spels0051), [SPELS0052](#spels0052), [SPELS0053](#spels0053), [SPELS0054](#spels0054), [SPELS0055](#spels0055)
- **Input System**: [SPELS0056](#spels0056), [SPELS0057](#spels0057)
- **Editor: Mold pre-baking and builds**: [SPELS0058](#spels0058), [SPELS0059](#spels0059), [SPELS0060](#spels0060), [SPELS0061](#spels0061), [SPELS0062](#spels0062), [SPELS0063](#spels0063), [SPELS0064](#spels0064), [SPELS0065](#spels0065), [SPELS0066](#spels0066), [SPELS0067](#spels0067), [SPELS0068](#spels0068), [SPELS0069](#spels0069), [SPELS0070](#spels0070), [SPELS0071](#spels0071), [SPELS0072](#spels0072), [SPELS0073](#spels0073), [SPELS0074](#spels0074), [SPELS0075](#spels0075), [SPELS0076](#spels0076), [SPELS0077](#spels0077), [SPELS0078](#spels0078), [SPELS0079](#spels0079), [SPELS0080](#spels0080), [SPELS0081](#spels0081), [SPELS0082](#spels0082)
- **Editor: settings, preview, and Input System generation**: [SPELS0083](#spels0083), [SPELS0084](#spels0084), [SPELS0085](#spels0085), [SPELS0086](#spels0086), [SPELS0087](#spels0087), [SPELS0088](#spels0088), [SPELS0089](#spels0089), [SPELS0090](#spels0090), [SPELS0091](#spels0091), [SPELS0092](#spels0092), [SPELS0093](#spels0093), [SPELS0094](#spels0094), [SPELS0095](#spels0095), [SPELS0096](#spels0096), [SPELS0097](#spels0097), [SPELS0098](#spels0098)
- **Generated folder, checks and output (1.2.0)**: [SPELS0099](#spels0099), [SPELS0100](#spels0100), [SPELS0101](#spels0101), [SPELS0102](#spels0102), [SPELS0103](#spels0103), [SPELS0104](#spels0104), [SPELS0105](#spels0105), [SPELS0106](#spels0106), [SPELS0107](#spels0107), [SPELS0108](#spels0108), [SPELS0111](#spels0111), [SPELS0112](#spels0112), [SPELS0113](#spels0113), [SPELS0114](#spels0114), [SPELS0115](#spels0115)
- **Ownership (1.3.0)**: [SPELS0109](#spels0109), [SPELS0110](#spels0110)
- **Added in 1.4.0**: [SPELS0116](#spels0116), [SPELS0117](#spels0117), [SPELS0118](#spels0118), [SPELS0119](#spels0119), [SPELS0120](#spels0120), [SPELS0121](#spels0121), [SPELS0122](#spels0122), [SPELS0123](#spels0123), [SPELS0124](#spels0124)
- **Added in 1.5.0**: [SPELS0125](#spels0125), [SPELS0126](#spels0126), [SPELS0127](#spels0127)

---

## Mold Pre-Baking and Scope Types

### SPELS0001 {#spels0001}

`The Mold has not been baked. In the Editor, run SPELs-DIecast > Rebuild open scenes.`

- **Conditions**: The Mold's pre-baked information (the data saved in MoldMetadata) is missing, or an old storage format was used at run time.
- **Cause**: One of these: you edited or added a Mold Prefab and did not regenerate, you deleted `Library`, or you updated the package and the storage format changed.
- **How to fix**: Run `SPELs-DIecast > Rebuild open scenes` from the Unity menu. Regeneration runs automatically when Play starts and at build time, so this happens mostly when you `Instantiate` a Mold directly in Edit Mode.
- **Common example**: Right after updating the package, a Mold was created from a script without regenerating.

### SPELS0002 {#spels0002}

`The spawn target is missing, or the Mold has not been baked.`

- **Conditions**: When registering a Spawner, the Transform to create under is missing, or the target Mold has no pre-baked information.
- **Cause**: It was registered after the Spawner was destroyed, or the Prefab has not been pre-baked as a Mold.
- **How to fix**: Register while the Spawner is alive. For a Mold, regenerate with `SPELs-DIecast > Rebuild open scenes` (ID: [SPELS0001](#spels0001)).
- **Common example**: A regular Prefab outside `PrefabRoot` was passed to `builder.Register(prefab)`.

### SPELS0003 {#spels0003}

`The Spawner has no owner component, factory table or parent Lifetime.`

- **Conditions**: A Spawner that uses the attribute form of `builder.Register()` was registered without one of the owner component, the Factory table, or the parent Lifetime.
- **Cause**: The Spawner's `MonoBehaviour` has been destroyed, or it is placed outside a Mold (somewhere with no parent `LifetimeObject`).
- **How to fix**: Place the Spawner in a Mold under a `LifetimeObject` and regenerate.
- **Common example**: An object with a Spawner was placed outside a Mold in the scene.

### SPELS0004 {#spels0004}

`{Mold}: The Mold's scope type is not set.`

- **Conditions**: The Mold Prefab has no scope type (a type derived from `LifetimeObject`) set. It appears when registering a Spawner, when validating a placed Mold, and when validating a Mold a Factory references.
- **Cause**: The "Scope type" in the Mold's Inspector is still empty. It is required for a Mold created with a Factory and for a Mold placed in a scene. In `1.2.0+`, **Validate Molds** reports a Mold that is neither (such as the base of a prefab variant) as information.
- **How to fix**: Select the source Prefab and choose the scope type in the MoldMetadata Inspector.
- **Common example**: You forgot to choose the scope type of a newly made Mold.

### SPELS0005 {#spels0005}

`{Mold}: The Mold's scope type was not found (it may have been renamed or deleted): {type name}`

- **Conditions**: The saved scope type's name cannot be resolved in the current assemblies.
- **Cause**: You changed the scope type class's name, namespace, or assembly, or deleted the class.
- **How to fix**: Choose the scope type again in the MoldMetadata Inspector. If you renamed it, regenerate after choosing again.
- **Common example**: A refactoring changed the namespace of the scope type.

### SPELS0006 {#spels0006}

`{Mold}: The scope type must be a concrete, non-generic LifetimeObject subclass: {type name}`

- **Conditions**: The scope type is not derived from `LifetimeObject`, is an abstract class, or is a generic type.
- **Cause**: A type that cannot be created was chosen as the scope type.
- **How to fix**: Change it to a concrete, non-generic class that inherits `LifetimeObject`.
- **Common example**: An abstract class was made the scope type.

### SPELS0007 {#spels0007}

`{Type}: There are several Factories of the same type. Select one with Inject(out factory, nameof(factory)).`

- **Conditions**: There are several Factory fields of the same type, and `Inject` did not specify which.
- **Cause**: In a component with two or more of `Factory<Action>` and the like, the field name was not passed.
- **How to fix**: Pass the field name, as in `resolver.Inject(out factory, nameof(factory))`.
- **Common example**: Two Factories of the same type were held, one "for enemies" and one "for bullets".

### SPELS0008 {#spels0008}

`{Type}: No factory binding was found. Check the Mold attribute and rebuild.`

- **Conditions**: There is no pre-baked information corresponding to the Factory received with `Inject`.
- **Cause**: `[Mold("...")]` is not attached, or you attached it and did not regenerate.
- **How to fix**: Attach `[Mold("path")]` to the Factory field and run `SPELs-DIecast > Rebuild open scenes`.
- **Common example**: A Factory field was added and `[Mold]` was forgotten.

### SPELS0009 {#spels0009}

`The scene data has not been generated. In the Editor, run SPELs-DIecast > Rebuild open scenes.`

- **Conditions**: At scene start, the scene's Mold catalog or scene information is missing.
- **Cause**: Regeneration has not finished, or the scene has not been saved again.
- **How to fix**: Save the scene and run `SPELs-DIecast > Rebuild open scenes`.
- **Common example**: Right after placing a Mold in the scene, a build was made without saving.

### SPELS0010 {#spels0010}

`{location}: {Prefab path} has no MoldMetadata. Bake the Mold in the Editor.`

- **Conditions**: The source Prefab of a placed Mold has no `MoldMetadata` attached.
- **Cause**: The Prefab is outside `PrefabRoot` (default `Assets/DIecastMolds`), or regeneration has not happened yet.
- **How to fix**: Move the Prefab under `PrefabRoot` and regenerate.
- **Common example**: A regular Prefab was placed in the scene as if it were a Mold.

### SPELS0011 {#spels0011}

`{location}: The argument slots of the placed Mold do not match its declaration. Rebuild the Prefab and check the scene overrides.`

- **Conditions**: The number of argument slots of a placed Mold does not match the scope type's `[MoldArgument]` declaration.
- **Cause**: After changing the scope type's `[MoldArgument]`, the Prefab regeneration or the update of the scene-side overrides has not been done.
- **How to fix**: Run `SPELs-DIecast > Rebuild open scenes` and re-enter the arguments in the placed Mold's Inspector.
- **Common example**: One more `[MoldArgument]` was added, and the Mold in the scene was not updated.

### SPELS0012 {#spels0012}

`{Mold}: The argument {type} of the placed Mold has not been filled in.`

- **Conditions**: In a Mold placed in a scene, a `[MoldArgument]` value has not been entered. It is detected both at start and at build time.
- **Cause**: A placed Mold needs every argument to be entered.
- **How to fix**: Enter the missing arguments in the placed Mold's Inspector (the check on the left marks an entered value). If you want to pass the value at Spawn time, do not place it in the scene; create it with a Factory.
- **Common example**: A Mold that needs arguments was placed directly in the scene without entering values.

### SPELS0013 {#spels0013}

`{Mold}: The scope type {type} could not be added.`

- **Conditions**: The scope type could not be added with AddComponent to a placed Mold.
- **Cause**: The scope type cannot be added as a `MonoBehaviour` (for example, a conflict with `DisallowMultipleComponent`).
- **How to fix**: Check that no `LifetimeObject` is already attached to the same Mold. Do not attach the scope type directly to the Mold's Prefab.
- **Common example**: The scope type was attached to the Prefab by hand.

## Spawn, Pooling, and Lifetime

### SPELS0014 {#spels0014}

`Cannot spawn because the owner Lifetime has already ended.`

- **Conditions**: A Factory's `Spawn` was called after the owning `LifetimeObject` had ended (End/Destroy already done).
- **Cause**: Spawn was called from async processing or an event after the owning scope ended.
- **How to fix**: Do not call Spawn once the owner has ended. Register subscriptions in `Subscribe` with `.AddTo(context.Lifetime)` so they are released at the end.
- **Common example**: A subscription of a destroyed enemy scope remained and tried to Spawn an explosion effect.

### SPELS0015 {#spels0015}

`A pool needs a live owner Lifetime and a retained count of 1 or more.`

- **Conditions**: When registering a `PooledFactory`, there is no owning Lifetime, or the retained count is less than 1.
- **Cause**: The owner has been destroyed, or 0 or less was passed as the retained count.
- **How to fix**: Specify the retained count with `Inject(out f, maxRetained: n)` as 1 or more (the default is 64).
- **Common example**: `maxRetained: 0` was used to try to disable the pool. If you do not want to pool, use `Factory<T>`.

### SPELS0016 {#spels0016}

`The retained count of a pool must be 1 or more.`

- **Conditions**: 0 or less was passed to `Inject(out f, maxRetained: n)`.
- **Cause**: The retained count is the upper limit of instances kept in the pool, so it must be 1 or more.
- **How to fix**: Pass 1 or more. If you do not use a pool, make the field's type `Factory<TDelegate>`.
- **Common example**: `maxRetained: 0` was passed.

### SPELS0017 {#spels0017}

`The pool has already been configured.`

- **Conditions**: An attempt was made to configure a pool that is already configured.
- **Cause**: An internal double configuration (normally this does not occur from user code).
- **How to fix**: Check that you have not registered a `PooledFactory` twice with the same Spawner. If it continues, report it.
- **Common example**: The Spawner's registration process was called twice.

### SPELS0018 {#spels0018}

`The pool failed to create an instance.`

- **Conditions**: The pool's creation process returned `null`.
- **Cause**: The scope's creation function returned `null` (an internal inconsistency).
- **How to fix**: Check whether an earlier exception appeared in the Console. If it continues, report it.
- **Common example**: The Mold's Prefab was destroyed partway through creation.

### SPELS0019 {#spels0019}

`The instance ended while it was being started.`

- **Conditions**: The instance ended or was destroyed while its start of use was being processed.
- **Cause**: Inside `Subscribe` or `Injected`, an End/Destroy of itself was requested.
- **How to fix**: Do not end yourself during the start of use. If you want to end, request End after the start of use has finished.
- **Common example**: In a `Subscribed` callback, an instance that met a condition was End-ed right away.

### SPELS0020 {#spels0020}

`The Lifetime has already been prepared.`

- **Conditions**: An attempt was made to prepare a `LifetimeObject` that is already prepared.
- **Cause**: The same scope was started twice (an internal double call).
- **How to fix**: Check that you are not calling a `LifetimeObject`'s start process yourself. Starting is done by SPELs-DIecast's Factory and the scene start.
- **Common example**: The start process was called directly from a method of the scope type.

### SPELS0021 {#spels0021}

`The scope is not prepared yet, or its container has already been built.`

- **Conditions**: The container was built before preparation, or against a scope that is already built.
- **Cause**: The order of starting broke down (an internal double call).
- **How to fix**: Do not call the start process yourself. If it continues, report it.
- **Common example**: A scope was `AddComponent`ed by hand and the start process was called.

### SPELS0022 {#spels0022}

`Build the parent container first.`

- **Conditions**: A child scope was about to be built while the parent scope's container was not built.
- **Cause**: The start order of parent and child is reversed.
- **How to fix**: Start the parent before the child. Normally the Factory and the scene start keep the order.
- **Common example**: A child Mold was enabled by hand before the parent started.

### SPELS0023 {#spels0023}

`The container cannot be built before the scope is prepared.`

- **Conditions**: Building the container or assigning the view was done before preparation finished.
- **Cause**: The order of starting broke down.
- **How to fix**: Do not call the start process yourself. If it continues, report it.
- **Common example**: A scope was `AddComponent`ed by hand and the container was touched right after.

### SPELS0024 {#spels0024}

`{Type}: Starting use did not finish.`

- **Conditions**: The start-of-use process did not run to the end.
- **Cause**: An exception occurred partway through the phases, or an async completion notification was not called.
- **How to fix**: Find the exception shown before this ID in the Console and fix it.
- **Common example**: An exception occurred inside `Injection` and the start of use was aborted.

### SPELS0025 {#spels0025}

`{Type} is not in the baked component list.`

- **Conditions**: A component you tried to register with `ComponentInChild<T>()` or the like is not in the pre-baked list.
- **Cause**: You did not regenerate, or the component is outside the Mold.
- **How to fix**: Run `SPELs-DIecast > Rebuild open scenes`. Put the components you register inside the same Mold.
- **Common example**: A component was added and Play was started without regenerating.

### SPELS0026 {#spels0026}

`This instance is not in a state where it can be started.`

- **Conditions**: A start of use was requested on an instance that is not in a startable state.
- **Cause**: A start was requested again on an instance already in use.
- **How to fix**: End the instance (return it to the pool) and then Spawn again.
- **Common example**: The result of a `Spawn` was reused for an instance before it was returned.

### SPELS0027 {#spels0027}

`{Type} cannot implement both IViewBindable and IViewUpdatable.`

- **Conditions**: One component implements both `IViewBindable` (the `View` property form) and `IViewUpdatable` (the `UpdateView` form).
- **Cause**: Two ways of updating the view were declared at once.
- **How to fix**: Implement only one of them. For a component you want to preview in the Editor, use `IViewBindable`.
- **Common example**: While migrating from the old form, both interfaces were left in.

### SPELS0028 {#spels0028}

`{Type}.View is null.`

- **Conditions**: The `View` of an `IViewBindable` returned `null`.
- **Cause**: It does not return `View => ViewBinding.Of(...)`, or it was evaluated before initialization.
- **How to fix**: `View` should return the same `ViewBinding` every time and must not be `null`. Make it with `ViewBinding.Of(source:, update:, updated:)`.
- **Common example**: `View` was implemented as `=> null`.

### SPELS0029 {#spels0029}

`A component that implements IViewBindable is required.`

- **Conditions**: A component that does not implement `IViewBindable` was passed to the preview.
- **Cause**: The preview targets only components using the `View` property form.
- **How to fix**: Implement `IViewBindable` on the component.
- **Common example**: A preview was tried on a component that only has `IViewUpdatable`.

### SPELS0030 {#spels0030}

`A child scope cannot be created in a preview.`

- **Conditions**: While a preview was running, a child scope was about to be created from inside `update`.
- **Cause**: A preview runs only `update` in Edit Mode. It does not include creating child scopes.
- **How to fix**: Do not `Spawn` or create child scopes inside `update`. Only update the display.
- **Common example**: `factory.Spawn()` was called inside `update`.

### SPELS0031 {#spels0031}

`Exactly {count} view input(s) are required.`

- **Conditions**: The number of view inputs passed to a `ViewBinding` does not match the type specification.
- **Cause**: The number of `source`s passed to `Of` does not match the form used (1 to 3).
- **How to fix**: Match the number of `source`s to the form of `ViewBinding.Of` you use (1 to 3).
- **Common example**: `update` takes two arguments, but only one `source` was passed.

### SPELS0032 {#spels0032}

`{Type} is a type managed by SPELs-DIecast and cannot be used as an argument.`

- **Conditions**: A type that SPELs-DIecast uses internally (`LifetimeArguments`, `LifecycleEventHub`) was specified as an argument of a Factory or Mold.
- **Cause**: These types are injected internally by DI, so they cannot be arguments.
- **How to fix**: Wrap it in your own type that carries the meaning (for example `record SpawnPosition(Vector3 Value)`) and pass that.
- **Common example**: `Factory<Action<LifetimeArguments>>` was declared.

### SPELS0033 {#spels0033}

`The factory argument type {type} is duplicated.`

- **Conditions**: Two or more arguments of the same type were declared or specified.
- **Cause**: Arguments are told apart by type, so you cannot pass the same type more than once.
- **How to fix**: Tell them apart by wrapping each in a type that carries its meaning (for example `record SpawnPosition(Vector3 Value)` and `record SpawnVelocity(Vector3 Value)`).
- **Common example**: The same type was listed twice, as in `Action<Vector3, Vector3>`.

### SPELS0034 {#spels0034}

`The factory argument sets differ.`

- **Conditions**: The set of arguments passed to an instance being reused differs from the previous one.
- **Cause**: Arguments of different types were passed to the same Factory.
- **How to fix**: A Factory's argument types are fixed. Spawn with the same set of types for the same Factory.
- **Common example**: On the second Spawn, an argument of a different type was passed.

### SPELS0035 {#spels0035}

`The factory argument {type} is missing.`

- **Conditions**: An argument of a type the Factory requires is not among the arguments passed.
- **Cause**: The argument's type does not match the Factory's declaration.
- **How to fix**: Pass it with the same types as the Factory's type arguments (A and B of `Action<A, B>`).
- **Common example**: It is a `Factory<Action<SpawnPosition>>`, but a value of another type was passed.

### SPELS0036 {#spels0036}

`{location}: A Mold argument type is null.`

- **Conditions**: The type in the scope type's `[MoldArgument(typeof(T))]` is `null`.
- **Cause**: The type passed to `typeof` could not be resolved (for example, a class after deletion or renaming).
- **How to fix**: Fix the type in `[MoldArgument]` to a type that exists.
- **Common example**: The argument type was deleted, but the attribute remained.

## Mold Paths and the Catalog

### SPELS0037 {#spels0037}

`A catalog entry has no Mold reference.`

- **Conditions**: An entry of the runtime catalog (`PrefabCatalog`) has no Mold reference.
- **Cause**: The catalog is broken, or the Prefab it referenced was deleted.
- **How to fix**: Rebuild the catalog with `SPELs-DIecast > Rebuild open scenes`.
- **Common example**: A Mold Prefab was deleted, and regeneration was not done.

### SPELS0038 {#spels0038}

`The Mold path is duplicated: {path}`

- **Conditions**: The catalog has the same Mold path twice.
- **Cause**: The regeneration result is broken, or it was edited by hand.
- **How to fix**: Regenerate the catalog. Do not edit it by hand.
- **Common example**: The generated folder (`Assets/SPELs-DIecast/Generated`) was rewritten by hand.

### SPELS0039 {#spels0039}

`The Mold is not in the runtime catalog: {path}`

- **Conditions**: The path specified with `[Mold("path")]` is not in the runtime catalog.
- **Cause**: The path is misspelled, or you added a Mold and did not regenerate.
- **How to fix**: The path is relative to `PrefabRoot`, without extension. Check the spelling and regenerate.
- **Common example**: `[Mold("Enemy")]` was written, but the Prefab's name was `Enemies/Enemy`.

### SPELS0040 {#spels0040}

`A Mold path cannot be empty.`

- **Conditions**: The Mold path is an empty string or only whitespace.
- **Cause**: `[Mold("")]` or an unset path was passed.
- **How to fix**: Write a path relative to `PrefabRoot`.
- **Common example**: The argument of `[Mold]` was left empty.

### SPELS0041 {#spels0041}

`A Mold path must be a relative path without a file extension: {path}`

- **Conditions**: The Mold path has whitespace before or after it, starts or ends with `/`, or has `.prefab` attached.
- **Cause**: The path is defined as relative to `PrefabRoot` and without an extension.
- **How to fix**: Write it like `Enemies/Enemy` (`/Enemies/Enemy.prefab` is not allowed).
- **Common example**: A path copied from the file explorer had `.prefab` on it.

### SPELS0042 {#spels0042}

`The Mold path is invalid: {path}`

- **Conditions**: The Mold path contains an empty separator, `.`, `..`, or a character that cannot be used.
- **Cause**: The path's format is invalid.
- **How to fix**: Use the form `A/B/C`, with an ordinary name for each segment.
- **Common example**: `Enemies//Enemy` or `../Enemy` was written.

### SPELS0043 {#spels0043}

`The Mold reference is missing: {path}`

- **Conditions**: The Mold reference for a path in the catalog is empty.
- **Cause**: The Prefab it referenced was deleted, or regeneration has not happened yet.
- **How to fix**: Run `SPELs-DIecast > Rebuild open scenes`.
- **Common example**: A Mold's Prefab was moved or deleted.

### SPELS0044 {#spels0044}

`The same Mold path points to different Prefabs across scenes: {path}`

- **Conditions**: In several scenes, the same Mold path points to different Prefabs.
- **Cause**: The per-scene catalogs disagree (a missed regeneration).
- **How to fix**: Save all the scenes and run `SPELs-DIecast > Rebuild open scenes`.
- **Common example**: The Prefab at the same path was swapped, but only some of the scenes were regenerated.

### SPELS0045 {#spels0045}

`The Mold is not registered: {path}`

- **Conditions**: A Mold not registered in `MoldObjects` was looked up.
- **Cause**: The Mold was looked up before the scene started, or it was not regenerated.
- **How to fix**: Use it after the scene has started. Regenerate.
- **Common example**: A Spawner was run before the scene was loaded.

## EventHub and Lifetime Registration

### SPELS0046 {#spels0046}

`The Lifetime value is undefined.`

- **Conditions**: A value that is not defined was passed as VContainer's `Lifetime`.
- **Cause**: An out-of-range integer was cast to the enum.
- **How to fix**: Use a defined value such as `Lifetime.Singleton`.
- **Common example**: It was cast like `(Lifetime)5`.

### SPELS0047 {#spels0047}

`{type} has conflicting Lifetimes: {existing} ({origin}) / {new} ({origin})`

- **Conditions**: An attempt was made to register the same service type with different `Lifetime`s.
- **Cause**: An event or Hub was registered in different places with different Lifetimes (such as Singleton and Scoped).
- **How to fix**: Unify one type to one `Lifetime`. The Origin in the message tells you where it was registered first.
- **Common example**: The same event was registered with different Lifetimes both in an Installer and in another Hub.

### SPELS0048 {#spels0048}

`The EventHub references itself in a cycle: {path}`

- **Conditions**: An `[EventHub]` references itself (indirectly) through a constructor or the like.
- **Cause**: The relationships in which a Hub references a Hub form a cycle.
- **How to fix**: Break the cycle. Split the shared part out into another Hub.
- **Common example**: Hub A receives Hub B, and Hub B receives Hub A.

### SPELS0049 {#spels0049}

`The EventHub nesting exceeds 8 levels: {path}`

- **Conditions**: The nesting of Hubs exceeded 8 levels.
- **Cause**: The chain of Hubs receiving Hubs is too deep.
- **How to fix**: Make the hierarchy shallower. Split a Hub that bundles too much.
- **Common example**: Hubs were stacked many levels deep, one per feature.

### SPELS0050 {#spels0050}

`{type} is not an instantiable Hub class.`

- **Conditions**: The type marked `[EventHub]` is not a class, or is abstract.
- **Cause**: A Hub must be a class that can be created.
- **How to fix**: Make it a concrete class (a `record` is fine).
- **Common example**: `[EventHub]` was attached to an interface or an abstract class.

### SPELS0051 {#spels0051}

`{type} has no EventHub attribute.`

- **Conditions**: The type used as a Hub does not have `[EventHub]`.
- **Cause**: A type registered as a Hub needs the attribute.
- **How to fix**: Attach `[EventHub(...)]` to the type.
- **Common example**: An ordinary record was about to be registered as a Hub.

### SPELS0052 {#spels0052}

`{type} has an invalid Lifetime: {value}`

- **Conditions**: An undefined `Lifetime` was passed to `[EventHub]`.
- **Cause**: A value outside the enum's range.
- **How to fix**: Use a defined value such as `Lifetime.Singleton`.
- **Common example**: `[EventHub((Lifetime)9)]` was written.

### SPELS0053 {#spels0053}

`{type} has more than one constructor marked [Inject].`

- **Conditions**: The Hub has several constructors marked `[Inject]`.
- **Cause**: DI cannot decide on a single constructor to use.
- **How to fix**: Mark only one constructor with `[Inject]`.
- **Common example**: Two constructors were made and both were marked `[Inject]`.

### SPELS0054 {#spels0054}

`{type} needs at least two parameters in total across the selected constructor and the [Inject] instance methods, including those of base types.`

- **Conditions**: The dependencies a Hub receives (the arguments of the constructor and the `[Inject]` methods) total fewer than 2.
- **Cause**: A Hub is for bundling several EventPorts. With one or none, there is no point in bundling.
- **How to fix**: Receive two or more `EventPort`s, or do not use a Hub and inject the `EventPort` directly.
- **Common example**: A Hub that receives only one `EventPort` was made.

### SPELS0055 {#spels0055}

`{type}: the parameter {parameter} of {member} ({type}) must be an EventPort or a Hub with the EventHub attribute.`

- **Conditions**: A Hub's dependency type is neither `EventPort<T>` nor a type marked `[EventHub]`.
- **Cause**: Only event channels and Hubs that bundle them can go in a Hub.
- **How to fix**: Make that argument an `EventPort<T>` or a type marked `[EventHub]`. Receive other dependencies outside the Hub.
- **Common example**: A Hub was made to receive a `Transform` or a settings ScriptableObject.

## Input System

### SPELS0056 {#spels0056}

`{name}: No Action asset is set on the InputSystemHost.`

- **Conditions**: No Action asset (`.inputactions`) is set on the `InputSystemHost`.
- **Cause**: The Action asset in the Inspector is empty.
- **How to fix**: In the `InputSystemHost` Inspector, set the `InputActionAsset` to use.
- **Common example**: The `InputSystemHost` of the Stage Mold was started without being set.

### SPELS0057 {#spels0057}

`The Map name is empty.`

- **Conditions**: A Map lease was requested with an empty Map name.
- **Cause**: There is an empty name in the `InputMapRequester`'s Maps.
- **How to fix**: Put a Map name that exists in the Action asset into Maps (you can choose from a list in the Inspector).
- **Common example**: An element was added to Maps and no name was chosen.

## Editor: Mold Pre-Baking and Builds

### SPELS0058 {#spels0058}

`The argument {type} cannot be serialized by Unity, so this Mold cannot be placed in a scene. Spawn it from a Factory instead.`

- **Conditions**: The `[MoldArgument]` of a Mold you tried to place in a scene includes a type Unity cannot serialize (such as `Dictionary`). It appears both in the Inspector's guidance and in the validation at build time.
- **Cause**: The arguments of a Mold placed in a scene are entered and saved in the Inspector, so only serializable types can be used.
- **How to fix**: Make the argument a serializable type (a `[Serializable]` type, a primitive, a `UnityEngine.Object`, and so on), or do not place the Mold in the scene and `Spawn` it with a Factory.
- **Common example**: A Mold whose argument uses `Dictionary<string, int>` was placed directly in a scene.

### SPELS0059 {#spels0059}

`{location}: The Mold attribute must be placed on a Factory field.`

- **Conditions**: `[Mold]` is attached to a field that is not a Factory (including interface and abstract types).
- **Cause**: `[Mold]` is only for `Factory<T>` / `PooledFactory<T>` fields.
- **How to fix**: Attach `[Mold]` to a Factory field.
- **Common example**: `[Mold]` was attached to a plain `GameObject` field.

### SPELS0060 {#spels0060}

`{location}: The owning component must implement ILifetimeSpawner.`

- **Conditions**: A component that has a Factory marked `[Mold]` does not implement `ILifetimeSpawner`.
- **Cause**: A Factory is held by a Spawner component registered in `SpawnConfigure`.
- **How to fix**: Implement `ILifetimeSpawner` on the component and call `builder.Register()` in `SpawnConfigure(SpawnerBuilder builder)`.
- **Common example**: A Factory field was put on a plain `MonoBehaviour`.

### SPELS0061 {#spels0061}

`{location}: A Factory must be a writable instance field.`

- **Conditions**: The Factory field is static, readonly, or const.
- **Cause**: DI assigns the Factory at run time, so a writable instance field is needed.
- **How to fix**: Remove `static` and `readonly`.
- **Common example**: It was declared as `readonly Factory<Action> factory;`.

### SPELS0062 {#spels0062}

`{location}: The Mold attribute is missing.`

- **Conditions**: The Factory field does not have `[Mold("path")]`.
- **Cause**: The attribute decides which Mold is created.
- **How to fix**: Attach `[Mold("path")]` to the field.
- **Common example**: A `Factory` was declared and the attribute was forgotten.

### SPELS0063 {#spels0063}

`{location}: Unsupported Factory type. Use Factory<TDelegate> or PooledFactory<TDelegate>.`

- **Conditions**: The type of the field marked `[Mold]` is neither `Factory<>` nor `PooledFactory<>`.
- **Cause**: There are only two supported types.
- **How to fix**: Make it `Factory<TDelegate>` (destroyed at the end of use) or `PooledFactory<TDelegate>` (returned to the pool).
- **Common example**: The field's type was left as `Func<...>`.

### SPELS0064 {#spels0064}

`{location}: The Factory type argument must be an Action or Func with 0 to 3 parameters.`

- **Conditions**: The Factory's type argument is not an `Action` / `Func` (0 to 3 arguments).
- **Cause**: `Spawn` takes at most 3 arguments.
- **How to fix**: Keep the arguments to 3 or fewer, and bundle more than that into one type.
- **Common example**: An `Action<A, B, C, D>` with 4 arguments was used.

### SPELS0065 {#spels0065}

`{location}: A Factory field of a base class cannot be hidden by a field with the same name.`

- **Conditions**: A derived class declared a Factory field with the same name as one in the base class.
- **Cause**: With the same name, you cannot tell which Factory is which.
- **How to fix**: Change the derived field's name.
- **Common example**: A `spawn` with the same name as the base's `spawn` was put in the derived class.

### SPELS0066 {#spels0066}

`{location}: No Prefab matches the Mold path: {path} (Mold folder: {PrefabRoot})`

- **Conditions**: There is no Prefab in the Mold folder for the path of `[Mold("path")]`.
- **Cause**: The path is misspelled, the Prefab is outside the Mold folder, or the folder itself does not exist.
- **How to fix**: Put the Prefab under the Mold folder shown in `ProjectSettings > SPELs-DIecast` and match the path. If the folder does not exist, you can create it on the same settings screen.
- **Common example**: `[Mold("Boss")]` was written, but the Prefab was at `Enemies/Boss`.

### SPELS0067 {#spels0067}

`{location}: The [MoldArgument] declarations of Mold {path} do not match the Factory arguments. Missing: [{types}], undeclared: [{types}].`

- **Conditions**: The set of the Factory's argument types does not match the `[MoldArgument]` of the referenced Mold's scope type.
- **Cause**: The argument types differ between the calling side (Factory) and the receiving side (Mold).
- **How to fix**: Look at "Missing" and "undeclared" in the message and match one side to the other. The order does not matter.
- **Common example**: `[MoldArgument(typeof(SpawnPosition))]` was added to the Mold, but the Factory's type argument was still `Action`.

### SPELS0068 {#spels0068}

`There are Mold paths that differ only by case: {path}`

- **Conditions**: There are several Mold paths that differ only in upper and lower case.
- **Cause**: They conflict on the case-insensitive file systems of Windows and macOS.
- **How to fix**: Tell the Prefab names apart by something other than case.
- **Common example**: `Enemy.prefab` and `enemy.prefab` were made separately.

### SPELS0069 {#spels0069}

`The RootLifetimeScope of SPELs-DIecast is set in VContainerSettings. Clear this setting, because the Root is created from the scene data.`

- **Conditions**: SPELs-DIecast's `RootLifetimeScope` is set as the `RootLifetimeScope` in the VContainer settings asset.
- **Cause**: SPELs-DIecast's Root is made from the scene's data, so it would duplicate VContainer's automatic Root.
- **How to fix**: Empty the `Root Lifetime Scope` in `VContainerSettings`.
- **Common example**: The Root was set following VContainer's instructions.

### SPELS0070 {#spels0070}

`The Mold cannot be baked because it contains a Missing Script.`

- **Conditions**: A component of the Mold has a script that cannot be found (Missing).
- **Cause**: The script was deleted or renamed, or the assembly changed.
- **How to fix**: Open the Prefab and remove the Missing component, or fix the script.
- **Common example**: A class was deleted but was not removed from the Prefab.

### SPELS0071 {#spels0071}

`{path}: A Mold is nested inside a Mold as a nested Prefab ({nested path}). Move the nested Prefab outside {PrefabRoot}, or place it as an independent Mold.`

- **Conditions**: Another Mold is inside a Mold as a nested Prefab (inside a Prefab, or inside a Mold placed in a scene).
- **Cause**: One Mold is the unit of one scope. Nesting would make it impossible to build the child's scope and would flatten it, so it is prohibited.
- **How to fix**: Move the Prefab you are nesting outside the Mold folder (make it a regular Prefab). If you need an independent scope, Spawn it as a separate Mold or place it in the scene.
- **Common example**: Another Mold's Prefab was put inside a Mold as a child.

### SPELS0072 {#spels0072}

`{path}: Do not place a LifetimeObject directly inside a Mold.`

- **Conditions**: A `LifetimeObject` (a scope) is placed directly inside a Mold Prefab.
- **Cause**: The scope is attached at run time from the scope type in the Mold's `MoldMetadata`.
- **How to fix**: Remove the `LifetimeObject` from the Prefab and choose it as the scope type in the MoldMetadata Inspector.
- **Common example**: A scope-type component was attached to the Prefab by hand.

### SPELS0073 {#spels0073}

`The dependency Mold is missing: {path}`

- **Conditions**: Another Mold referenced by a Mold's Factory cannot be found.
- **Cause**: The referenced Prefab was deleted or moved.
- **How to fix**: Fix the path in `[Mold("path")]`, or put the Prefab back and regenerate.
- **Common example**: A referenced Prefab was moved to another folder.

### SPELS0074 {#spels0074}

`Save the scene that uses SPELs-DIecast first.`

- **Conditions**: The scene that uses SPELs-DIecast has not been saved yet (there is no file).
- **Cause**: The catalog is made from the scene's file.
- **How to fix**: Save the scene, and then regenerate, Play, or build.
- **Common example**: Play was attempted with a new, unsaved scene.

### SPELS0075 {#spels0075}

`{scene}: {path}: Add components of a placed Mold to the original Prefab.`

- **Conditions**: Components were added only on the scene to a Mold placed in the scene.
- **Cause**: A Mold's components are targets of pre-baking, and components added on the scene side are not reflected.
- **How to fix**: Add the components to the original Prefab.
- **Common example**: `Add Component` was done on the scene's instance.

### SPELS0076 {#spels0076}

`{scene}: {path}: The placed Mold cannot be identified because the hierarchy of the scene being built differs from the saved scene. Check for build steps that change the scene hierarchy before SPELs-DIecast runs.`

- **Conditions**: The hierarchy of the scene being built differs from the saved scene, and a placed Mold cannot be identified.
- **Cause**: A build step that runs before SPELs-DIecast (such as `IProcessSceneWithReport`) changed the scene's hierarchy.
- **How to fix**: Make that build step run after SPELs-DIecast, or do not change the hierarchy.
- **Common example**: There is a pre-build step that reorders the scene's objects.

### SPELS0077 {#spels0077}

`{path} holds an asset that is not a PrefabCatalog. Stopped to avoid overwriting it. Move or delete it, then run again.`

- **Conditions**: The place where the catalog is to be written holds an asset of a different kind.
- **Cause**: It stops so as not to overwrite the asset (an inconsistency in `Library`, or a file placed by hand).
- **How to fix**: Move aside or delete the asset at that path, and run again.
- **Common example**: A different asset was put in the generated folder.

### SPELS0078 {#spels0078}

`Run this in Edit Mode.`

- **Conditions**: `Rebuild open scenes` or pre-baking was run during Play.
- **Cause**: Pre-baking works only in Edit Mode.
- **How to fix**: Stop Play and then run it.
- **Common example**: Regeneration was run from the menu during Play.

### SPELS0079 {#spels0079}

`Run MoldAuthoring.PrepareBuild(options.scenes) first: {scene}`

- **Conditions**: A scene to build has no catalog. It happens when you build scenes other than `EditorBuildSettings.scenes` with your own script.
- **Cause**: The pre-baking before the build was not called.
- **How to fix**: Call `MoldAuthoring.PrepareBuild(options.scenes)` right before `BuildPipeline.BuildPlayer` (up to `1.4.x` it is `MoldBaker.PrepareBuild`, and the message shows that name).
- **Common example**: A homemade CI build script did not call pre-baking.

### SPELS0080 {#spels0080}

`The scene and its catalog do not match. Save the scene and rebuild: {scene}`

- **Conditions**: The list of Molds derived from the scene's contents differs from the saved catalog.
- **Cause**: You changed the scene and did not regenerate.
- **How to fix**: Save the scene and run `SPELs-DIecast > Rebuild open scenes`.
- **Common example**: A Mold was swapped, and the build was made without saving.

### SPELS0081 {#spels0081}

`SPELs-DIecast needs Reload Scene on entering Play Mode. Check Enter Play Mode Settings.`

- **Conditions**: When Play starts, "Reload Scene" is disabled in `Enter Play Mode Settings`.
- **Cause**: If the scene reload is skipped, the result of pre-baking is not reflected in Play.
- **How to fix**: Enable `Reload Scene` in `Project Settings > Editor > Enter Play Mode Settings`.
- **Common example**: Reload Scene had been turned off to make Play start faster.

### SPELS0082 {#spels0082}

`Cannot generate the EventHub retention settings: {reason}`

- **Conditions**: At build time, the settings (`link.xml`) that protect `[EventHub]` from IL2CPP code stripping cannot be made.
- **Cause**: The validation of a Hub failed (the cause is in the following message).
- **How to fix**: Fix the Hub following the content of the following message (if there is another ID starting with `SPELS`, follow that ID).
- **Common example**: A Hub's dependency included a type that is not an `EventPort`.

## Editor: Settings, Preview, and Input System Generation

### SPELS0083 {#spels0083}

`Specify a folder under Assets (for example: {default}).`

- **Conditions**: In `prefabRoot` of `ProjectSettings/SPELs-DIecast.json`, or on the settings screen, a path outside `Assets`, or just `Assets` itself, was specified.
- **Cause**: The Mold folder must be in the form `Assets/<folder>`.
- **How to fix**: Specify a folder under `Assets`, such as `Assets/DIecastMolds`.
- **Common example**: `Packages/...` or a folder outside the project was specified.

### SPELS0084 {#spels0084}

`The path cannot contain empty separators, "." or "..".`

- **Conditions**: The Mold folder's path contains an empty separator (`//`), `.`, or `..`.
- **Cause**: The path's format is invalid.
- **How to fix**: Write it in the form `Assets/A/B`, using only ordinary names.
- **Common example**: `Assets/../Molds` was written.

### SPELS0085 {#spels0085}

`The Mold folder cannot be inside the generated folder ({generated}).`

- **Conditions**: The Mold folder was set inside the generated folder (`Assets/SPELs-DIecast/Generated`).
- **Cause**: Generated files are overwritten on regeneration, so they are kept apart from where you put Prefabs.
- **How to fix**: Specify a place outside the generated folder.
- **Common example**: `Assets/SPELs-DIecast/Generated/Molds` was specified.

### SPELS0086 {#spels0086}

`Cannot read {file}, so the default {default} is used: {reason}`

- **Conditions**: The settings file `ProjectSettings/SPELs-DIecast.json` cannot be read (for example, broken JSON).
- **Cause**: The file is broken or cannot be read.
- **How to fix**: Fix the JSON in the file. If you delete it, it returns to the default `Assets/DIecastMolds`.
- **Common example**: A merge conflict marker was left in the JSON.

### SPELS0087 {#spels0087}

`{file}: prefabRoot is invalid, so the default {default} is used: {reason}`

- **Conditions**: The value of `prefabRoot` in the settings file is invalid.
- **Cause**: The path's format is invalid (the reason appears at the end of the message).
- **How to fix**: Fix `prefabRoot` according to the reason at the end.
- **Common example**: `Packages/...` was written in `prefabRoot`.

### SPELS0088 {#spels0088}

`Saved preview inputs were discarded because the components changed.`

- **Conditions**: The composition of the Mold's components changed, and the saved preview inputs were discarded (a warning).
- **Cause**: Components were added, removed, or swapped, so the saved inputs can no longer be matched.
- **How to fix**: If needed, enter the preview inputs again. It does not affect behavior.
- **Common example**: A component with `IViewBindable` was added to the Mold.

### SPELS0089 {#spels0089}

`{Type}.View could not be read. {reason}`

- **Conditions**: An exception occurred when trying to get `View` during pre-baking (a warning).
- **Cause**: Inside the `View` property, something that cannot be used in Edit Mode (such as an uninitialized reference) is touched.
- **How to fix**: In building `View`, do not use references that exist only at run time. Check the reason at the end of the message.
- **Common example**: Inside `View`, the result of a `GetComponent` was referenced before initialization.

### SPELS0090 {#spels0090}

`{Type}.{input}: the type {type} cannot be serialized in the Unity Inspector.`

- **Conditions**: The type of a `ViewBinding` input cannot be serialized by the Inspector.
- **Cause**: Preview inputs are entered and saved in the Inspector, so only types Unity can serialize can be used.
- **How to fix**: Make the input's type a serializable type (a `[Serializable]` type, a primitive, a `UnityEngine.Object`, and so on).
- **Common example**: A `Dictionary` was used as an input.

### SPELS0091 {#spels0091}

`Old preview inputs of {Type} were discarded because the argument set changed.`

- **Conditions**: The composition of a `ViewBinding`'s inputs changed, and the old saved preview inputs were discarded (a warning).
- **Cause**: Inputs were added or removed, or their types were changed.
- **How to fix**: If needed, enter the preview inputs again. It does not affect behavior.
- **Common example**: One more `source` was added to `ViewBinding.Of`.

### SPELS0092 {#spels0092}

`{upper map} / {lower map}: {path} overlaps. If both can be active at the same time, set their order in InputMapPriority.`

- **Conditions**: When generating Input System events from a `.inputactions`, two Maps bind the same key (a warning).
- **Cause**: If the same key overlaps in Maps that are enabled at the same time, it is undecided which one receives the press.
- **How to fix**: Set the Maps' order in `InputMapPriority` (the upper one receives first). You can ignore it if they are never enabled at the same time.
- **Common example**: The Gameplay and UI Maps both used the `Space` key.

### SPELS0093 {#spels0093}

`{map}/{action}: Skipped because it would get the same identifier ({identifier}) as another Action. Rename it.`

- **Conditions**: At event generation, an Action would get the same C# identifier as another Action (a warning; that Action is not generated).
- **Cause**: There are several Actions that become the same once symbols and letter case in the names are ignored.
- **How to fix**: Rename one of the Actions.
- **Common example**: `Fire` and `fire` were made in the same Map.

### SPELS0094 {#spels0094}

`Skipped: a PassThrough Action has no defined phase. Handle it with a hand-written bridge.`

- **Conditions**: A `PassThrough` Action is among the targets of event generation (a warning; that Action is not generated).
- **Cause**: A PassThrough has no defined start and completion phases, so it cannot be made into an event.
- **How to fix**: Handle it with a handwritten bridge (a class that subscribes to the `Action` and converts it into game events).
- **Common example**: Mouse movement was defined as a `PassThrough`.

### SPELS0095 {#spels0095}

`Skipped: the value type cannot be determined from expectedControlType "{type}" (Axis, Integer, Vector2 and Vector3 are supported).`

- **Conditions**: The `expectedControlType` of a `Value` Action is unsupported (a warning; that Action is not generated).
- **Cause**: The value's type cannot be decided (the supported ones are Axis, Integer, Vector2, and Vector3).
- **How to fix**: Make `expectedControlType` a supported type.
- **Common example**: A `Value` Action was made with `expectedControlType` set to `Button`.

### SPELS0096 {#spels0096}

`{path} is outside Assets, so no events are generated. Copy it under Assets first.`

- **Conditions**: Generation was tried from a `.inputactions` outside `Assets` (such as in `Packages`) (a warning).
- **Cause**: The rule is that generated output is written under `Assets`.
- **How to fix**: Copy the `.inputactions` under `Assets` and then generate.
- **Common example**: Generation was tried from the `.inputactions` of a sample inside the package.

### SPELS0097 {#spels0097}

`{path} was not written by the generator, so it is not overwritten. Rename it, or delete it and generate again.`

- **Conditions**: There is already a file at the output location that was not written by the generator (a warning; nothing is written).
- **Cause**: To avoid overwriting, without asking, a file of the same name that the user wrote.
- **How to fix**: If it is your own file, rename it. If you do not need it, delete it and then generate.
- **Common example**: There was a handwritten `*InputEvents.cs` with the same name.

### SPELS0098 {#spels0098}

`VContainer diagnostics (EnableDiagnostics in VContainerSettings) is on for a Player build that is not a Development build. ...`

- **Conditions**: A Player that is not a Development Build is being built while Enable Diagnostics in `VContainerSettings` is on (a warning; `1.1.4+`).
- **Cause**: VContainer's diagnostics collect a stack trace for every registration. The time to create individuals in the Player grows with the number of registrations (the value depends on the machine and the project).
- **How to fix**: Turn Enable Diagnostics off in `VContainerSettings`. Turn it on only while you use the Diagnostics window, and check Development Build if you profile a Player with it on. The warning only tells you: your settings are not changed and the build continues.
- **Common example**: A build for distribution was made with diagnostics left on from development.

## Generated Folder, Checks and Output (1.2.0)

### SPELS0099 {#spels0099}

`The generated folder and the Mold folder ({root}) cannot contain each other.`

- **Conditions**: When saving `generatedRoot` or `prefabRoot`, one folder would contain the other (`1.2.0+`).
- **Cause**: Generated files and Molds mixed in one place would be treated as Molds.
- **How to fix**: Move one of them outside the other.
- **Common example**: Choosing a `Generated` folder under the Mold folder.

### SPELS0100 {#spels0100}

`The generated folder cannot be inside a folder named "{segment}", because Unity excludes it from the build or always includes it.`

- **Conditions**: `generatedRoot` is inside a special folder such as `Resources` or `Editor` (`1.2.0+`).
- **Cause**: Unity leaves such folders out of builds or always includes them.
- **How to fix**: Choose an ordinary folder.
- **Common example**: Choosing `Assets/Game/Resources/Generated`.

### SPELS0101 {#spels0101}

`The generated folder cannot contain "{segment}", because Unity does not import folders with this name.`

- **Conditions**: A part of `generatedRoot` has a name Unity does not import, such as one ending in `~` or starting with `.` (`1.2.0+`).
- **Cause**: Catalogs in such folders do not get into builds.
- **How to fix**: Use a name Unity imports.
- **Common example**: Choosing `Assets/Generated~`.

### SPELS0102 {#spels0102}

`The generated folder cannot contain "{segment}", because the name is not valid on every platform.`

- **Conditions**: A part of `generatedRoot` has a name that is not valid on other operating systems (`1.2.0+`).
- **Cause**: It works on one machine and fails on another or on CI.
- **How to fix**: Use a name valid everywhere.
- **Common example**: Using a name such as `Assets/Gen:1`.

### SPELS0103 {#spels0103}

`Specify a folder inside the project, relative to its root (for example: Docs/spels). Folders managed by Unity or git cannot be used.`

- **Conditions**: `ai.outputRoot` points outside the project, is absolute, or is a folder such as `Library`, `Logs`, `Temp` or `.git` (`1.2.0+`).
- **Cause**: Output is written to a folder you manage inside the project.
- **How to fix**: Give a path relative to the project root.
- **Common example**: Choosing `Logs/spels-ai`.

### SPELS0104 {#spels0104}

`The generated assets cannot be moved, so nothing was changed. {reasons}`

- **Conditions**: Changing `generatedRoot` and some catalog cannot be moved (`1.2.0+`). Nothing changes.
- **Cause**: An asset with the same name already exists at the destination, or the destination cannot be created.
- **How to fix**: Fix the files named in the reasons and save again.
- **Common example**: A `Catalog_*.asset` placed by hand at the destination.

### SPELS0105 {#spels0105}

`The generated assets could not be moved back after a failure. Move them by hand in the Project window: {paths}`

- **Conditions**: A move failed partway and moving back failed too (`1.2.0+`).
- **Cause**: Usually a reason outside Unity, such as a locked file.
- **How to fix**: Move the listed assets back in the Project window, not in Explorer (which changes GUIDs).
- **Common example**: Another process had a file open.

### SPELS0106 {#spels0106}

`{file} cannot be read, so it was not overwritten. Fix or delete the file, then save again: {reason}`

- **Conditions**: Saving settings while the settings file is broken (`1.2.0+`).
- **Cause**: So that saving from the window does not destroy content you could fix by hand.
- **How to fix**: Fix or delete the file, then save again.
- **Common example**: Saving while merge conflict markers remain in the JSON.

### SPELS0107 {#spels0107}

`{file}: {name} is invalid, so {fallback} is used: {reason}`

- **Conditions**: A value in the settings file cannot be used (logged as an error, `1.2.0+`).
- **Cause**: A wrong type or an unusable path.
- **How to fix**: Fix the value with the shown name.
- **Common example**: Writing a boolean as a string, such as `"ai.enabled": "yes"`.

### SPELS0108 {#spels0108}

`{scene}: A catalog for this scene is outside the generated folder: {path}. A new one is created at {path}.`

- **Conditions**: A catalog of the scene remains outside the current `generatedRoot` (warning, `1.2.0+`).
- **Cause**: It was moved by hand, or only the settings file was edited.
- **How to fix**: Delete the old catalog if you do not need it, or move it into the generated folder. It is never deleted automatically.
- **Common example**: Editing `generatedRoot` in `SPELs-DIecast.json` directly.

### SPELS0111 {#spels0111}

`{Mold}: {object}: {Type} could not be injected because {type} could not be resolved in {Scope} or its parents. ...`

- **Conditions**: A dependency cannot be resolved inside `Injection` (warning; the exception itself is thrown unchanged, `1.2.0+`).
- **Cause**: The type is not registered in that scope or a parent, or the Mold is spawned under an unexpected parent.
- **How to fix**: Register the type in the `Install` of the scope that should own it, and check the parent that spawns the Mold.
- **Common example**: Registering a service needed by a child in a sibling scope.

### SPELS0112 {#spels0112}

`{asset}: {object}.{field}: The referenced object is missing (it was deleted, or its file was not imported).`

- **Conditions**: **Validate Molds** finds a serialized reference whose target is gone (`1.2.0+`).
- **Cause**: The target was deleted, or its file was not imported.
- **How to fix**: Reassign the reference or restore the target.
- **Common example**: Opening on another machine a prefab that refers to an asset not in Git.

### SPELS0113 {#spels0113}

`{asset}: {object}.{field}: No object is assigned.`

- **Conditions**: **Validate Molds** finds an unassigned reference in your own script (information, only in the JSON report, `1.2.0+`).
- **Cause**: It may be optional or forgotten; SPELs-DIecast cannot tell.
- **How to fix**: Assign it if it is required; otherwise leave it.
- **Common example**: Destroying the target before saving, which saved an empty reference.

### SPELS0114 {#spels0114}

`The AI support output is off. Turn it on in Project Settings > SPELs-DIecast, or set ai.enabled in {file}.`

- **Conditions**: Running `MoldBatch.Export` while `ai.enabled` is off (`1.2.0+`).
- **Cause**: AI output is off by default.
- **How to fix**: Turn it on in Project Settings or write `"ai.enabled": true` in the settings file.
- **Common example**: Calling Export on CI without turning it on.

### SPELS0115 {#spels0115}

`-spelsReport needs a file path.`

- **Conditions**: No path follows `-spelsReport` (`1.2.0+`).
- **Cause**: The argument is missing.
- **How to fix**: Add a path, as in `-spelsReport Logs/spels.json`.
- **Common example**: Writing `-spelsReport -quit`.

## Ownership (1.3.0)

### SPELS0109 {#spels0109}

`OwnedLifetime.Usage can only be used while the scope is in use. The use has not started, or has already ended.`

- **Conditions**: `OwnedLifetime.Usage` is passed to `IOwnershipTracker.Track` before a use starts or after it ends (`1.3.0+`).
- **Cause**: A `Usage` target is destroyed when the current use ends. Outside a use, there is no such moment.
- **Fix**: Call it during a use, such as in `Injection` or a subscription. Use `OwnedLifetime.Scope` for a target that should survive a return to the pool.
- **Common example**: A callback that ran late, after the return, tracked an object.

### SPELS0110 {#spels0110}

`The object is already tracked with a different policy ({lifetime}, {visibility}). Call Untrack first to change it.`

- **Conditions**: A tracked target is tracked again with a different `OwnedLifetime` or `OwnedVisibility` (`1.3.0+`).
- **Cause**: Silently overwriting the settings would make the result depend on the call order.
- **Fix**: To change the settings, call `Untrack` first, then `Track`.
- **Common example**: Two components tracked the same target with different settings.

## Added in 1.4.0

### SPELS0116 {#spels0116}

`{Scope}: Cleanup of an instance whose GameObject had already been destroyed failed. {exception}`

- **When**: Cleanup after the instance's GameObject was destroyed threw an exception (warning only).
- **Cause**: `Release` or similar code touches a destroyed GameObject or component.
- **Fix**: Check that the object still exists before touching it. The original exception is at the end of the message.
- **Common example**: A scene change destroyed the instance first, and `Release` touched its `Transform`.

### SPELS0117 {#spels0117}

`{Mold}: Cannot spawn because the Transform of the spawner has been destroyed.`

- **When**: `Spawn` was called after the spawner's `Transform` was destroyed.
- **Cause**: There is no display parent for the new instance.
- **Fix**: Spawn while the spawner exists. Stop asynchronous work with `context.Lifetime.CancellationToken`.
- **Common example**: A delayed callback of a destroyed screen called `Spawn`.

### SPELS0118 {#spels0118}

`{Mold}: Prewarm cannot create more instances than the pool retains. Pass a count of {max} or less, or raise maxRetained.`

- **When**: The `count` given to `Prewarm` is larger than `maxRetained`.
- **Cause**: The pool cannot keep the extra instances.
- **Fix**: Lower `count`, or raise `maxRetained` in `Inject`.
- **Common example**: `Prewarm(16)` on a pool with `maxRetained: 8`.

### SPELS0119 {#spels0119}

`{asset}: {count} components of {type} are not registered automatically, because the scope could not tell them apart.`

- **When**: **Validate Molds** found a Mold with two or more components of one type (information, not counted as an error).
- **Cause**: They cannot be told apart by type, so they are not registered automatically.
- **Fix**: Leave it if nothing needs them. Otherwise, give them different types or write `Register`.
- **Common example**: Two identical view components on one Mold.

### SPELS0120 {#spels0120}

`A Prefab already exists at the Mold path: {path}. Change it with MoldAuthoring.Edit.`

- **When**: There is already a Prefab at the path given to `MoldAuthoring.Create`.
- **Cause**: It stops to avoid overwriting.
- **Fix**: Use `Edit` to change it.
- **Common example**: A creation script was run twice.

### SPELS0121 {#spels0121}

`No Mold was found at {path}. Create it with MoldAuthoring.Create.`

- **When**: The target of `MoldAuthoring.Edit` and similar does not exist.
- **Cause**: A wrong path, or the Mold has not been created.
- **Fix**: Check the path from the Mold folder, without the extension.
- **Common example**: A path starting with `Assets/` was passed.

### SPELS0122 {#spels0122}

`{Type}.{field} is not a serialized object reference. / {Type}.{field} cannot hold a {type}.`

- **When**: The field given to `MoldAuthoring.SetReference` does not exist, or the type does not fit.
- **Cause**: Unity silently sets a mismatched reference to `null`, so it stops first.
- **Fix**: Check the field name (`[SerializeField]`) and the type you pass.
- **Common example**: A field was renamed and the creation script was not updated.

### SPELS0123 {#spels0123}

`Unity could not save the Mold: {path}. See the Console. / {path}: {Type} cannot be saved in a Prefab. Put the class in a script file with the same name.`

- **When**: Unity cannot save the created or edited Mold.
- **Cause**: Usually the component class is not in a script file with the same name.
- **Fix**: Put one class per file under `Assets`.
- **Common example**: A component was declared inside a test class.

### SPELS0124 {#spels0124}

`The script folder must be under Assets / A script already exists / A type with this name already exists / not a valid C# name / argument type`

- **When**: The options do not allow the Lifetime script to be generated.
- **Cause**: It writes nothing, so that existing code is not overwritten.
- **Fix**: Fix the class name, folder or argument types. If the type exists, pass it as `ExistingScopeType`.
- **Common example**: Generation was run twice for one Mold.

## Added in 1.5.0

### SPELS0125 {#spels0125}

`{name} is not a catalog generated by SPELs-DIecast.`

- **Conditions**: A `ScriptableObject` that is not a generated catalog was passed to `MoldTestHost.WithCatalog` (`1.5.0+`).
- **Cause**: The parameter type is `ScriptableObject`, so other assets can be passed too.
- **How to fix**: Pass the generated catalog of that scene (`Catalog_*.asset`).
- **Common example**: A different settings asset was loaded and passed.

### SPELS0126 {#spels0126}

`{Type}: ComponentTestHost cannot set up Factories. Use MoldTestHost with a baked Mold.`

- **Conditions**: The GameObject given to `ComponentTestHost` has a component with a Factory (`ILifetimeSpawner`) (`1.5.0+`).
- **Cause**: Setting up a Factory needs the information of a baked Mold.
- **How to fix**: Spawn the baked Mold with `MoldTestHost` and test it.
- **Common example**: A component that spawns enemies was passed to `ComponentTestHost` as is.

### SPELS0127 {#spels0127}

`{Type} belongs to DIecast.Testing, which is only for tests and is not included in Player builds. Move this code to an Editor folder or to a test assembly (asmdef).`

- **Conditions**: Game code (in neither an `Editor` folder nor an asmdef) used a type of `DIecast.Testing` (compile error, `1.5.0+`).
- **Cause**: The test helpers are not included in Player builds, so the build would fail.
- **How to fix**: Move the code to an `Editor` folder or to a test asmdef. Wrapping it in `#if UNITY_EDITOR` is also an error.
- **Common example**: Code for checking behavior was written in a component script.
