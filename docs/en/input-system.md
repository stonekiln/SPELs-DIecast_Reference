---
title: Input System Integration
description: How to choose between sharing, exclusivity, and priority when switching screens, steps based on Samples~/InputSystem (Gameplay), the gate that blocks UI click-through, and code generation.
---

# Input System Integration

This is an optional integration that bridges Actions of Unity's new Input System (`com.unity.inputsystem`) to an instance scope's `EventPort<T>` and to the usage lifetime lifetime (`UsageLifetime`). All the public types are available with **`using DIecast.Events;`**.

::: info Status and what has been verified
- This feature is **experimental**. It has been checked within the range of the Unity Editor's Play Mode and virtual devices (`InputTestFixture`); device builds and IL2CPP environments are unverified.
- It is enabled automatically when the project has `com.unity.inputsystem` (`1.0.0+`). The gate that blocks UI click-through (`InputUiGate`) additionally needs `com.unity.ugui` (`1.0.0+`).
:::

---

## 1. Choosing When Switching Screens (Shared / Exclusive / Priority)

| What you want to do | Setting to use | Behavior |
|---|---|---|
| **Several features on a normal screen use the same Map** | `InputMapRequester` (`exclusive` OFF) | Shared by reference counting. The Map stays enabled until the last one ends. |
| **Stop all input behind a pause screen or modal, only while it is shown** | `InputMapRequester` (`exclusive` ON) | Only the Map of the last exclusive request is enabled, and when the modal ends, the previous state is restored automatically. |
| **Several Maps are enabled at once, but you want the upper one to win only for a specific key (for example Enter)** | An `InputMapPriority` asset (**Create > SPELs-DIecast > Input Map Priority**) | Priority is decided by **the order from the top**, not by numbers; when the same key conflicts, only the higher Map is notified (other keys still reach the lower Maps). |
| **Prevent a click on a uGUI button from going through to an Action behind it** | The `InputUiGate` component | When a pointer is pressed, it judges in the same frame with `EventSystem.current.RaycastAll` and blocks clicks on UI. |

```mermaid
flowchart TB
    InputRoot["Parent: Input Mold (InputSystemLifetime)\nInputSystemHost + Bridge + InputUiGate"]
    MainView["Child 1: normal screen Mold\nInputMapRequester (shared)"]
    ModalDialog["Child 2: modal Mold\nInputMapRequester (Exclusive = ON)"]

    InputRoot --> MainView
    InputRoot --> ModalDialog
```

### Safety Rules for Presses and Screen Switching
- **Preventing accidental fires from held keys**: the initial notification for a key or button that was already held before the Map became enabled is discarded automatically (after switching, release it once and press it again).
- **Fixing the owner of a press**: the subscriber that received the moment of the press keeps receiving up to `Canceled`, and at the end things are cleaned up in the order "release the bridge subscription → Disable the Map".
- **When `InputUiGate` applies**: the scene needs an `EventSystem` (uGUI), and only `Pointer` device input is blocked (keyboard and gamepad input are not blocked). With the default `onlyInteractive = true`, only presses on operable UI such as buttons are blocked, and background panels and the like let them through.

---

## 2. Running the Minimal Sample (Based on `Samples~/InputSystem`)

These are the steps to run the bundled **InputSystem** sample (Map name: **`Gameplay`**, Actions: `Confirm` / `Move`) as it is.

1. In the Package Manager, under SPELs-DIecast, run **Samples > InputSystem > Import**.
2. Create `Samples/Input.prefab` in the Mold folder (default `Assets/DIecastMolds`), and choose `InputSampleLifetime` as the scope type in the root's `MoldMetadata`.
3. Attach the following to child GameObjects:
   - **`InputSystemHost`**: set `SampleInput.inputactions` as the Action asset (if there is only one Map, Priority can be left empty).
   - **`InputMapRequester`**: add **`Gameplay`** to `Maps`.
   - **`InputSampleBridge`** and **`InputSampleConsumer`** (in a real game you can place the Consumer on the child scope side).
4. Place the Prefab in a scene and Play, click the Game view, and use Enter, WASD, or a gamepad. `Confirm ...` / `Move ...` is printed to the Console.

### The Bundled Sample's Code (`InputSampleBridge.cs` / `InputSampleLifetime.cs` / `InputSampleConsumer.cs`)

> `InputAction.CallbackContext` is a struct that is valid only during the callback, so always read `ReadValue<Vector2>()` inside the lambda and copy it into a `record`. Also, when you inherit `InputSystemLifetime`, always call `base.Install` / `base.Register`.

```csharp
// InputEvents.cs
using DIecast.Events;
using UnityEngine;
using VContainer;
using VContainer.Unity;

namespace DIecast.Samples.InputSample
{
    public record ConfirmInputEvent(InputPhase Phase) : EventObject;
    public record MoveInputEvent(InputPhase Phase, Vector2 Value) : EventObject;

    public class InputSampleEventInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEvent<ConfirmInputEvent>();
            builder.RegisterEvent<MoveInputEvent>();
        }
    }
}
```

```csharp
// InputSampleBridge.cs (attached to a child of the Prefab)
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;

namespace DIecast.Samples.InputSample
{
    public class InputSampleBridge : MonoBehaviour, ISubscriberComponent
    {
        InputMapLeases leases;
        EventPort<ConfirmInputEvent> confirmEvents;
        EventPort<MoveInputEvent> moveEvents;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out leases);
            resolver.Inject(out confirmEvents);
            resolver.Inject(out moveEvents);
        }

        public void Subscribe(SubscriptionContext context)
        {
            InputActionBridge.Publish(leases, leases.Find("Gameplay/Confirm"), confirmEvents,
                (phase, _) => new ConfirmInputEvent(phase)).AddTo(context.Lifetime);
            InputActionBridge.Publish(leases, leases.Find("Gameplay/Move"), moveEvents,
                (phase, input) => new MoveInputEvent(phase, input.ReadValue<Vector2>())).AddTo(context.Lifetime);
        }
    }
}
```

```csharp
// InputSampleLifetime.cs (chosen in the MoldMetadata on the Prefab root)
using DIecast.Events;
using DIecast.Scopes;

namespace DIecast.Samples.InputSample
{
    public class InputSampleLifetime : InputSystemLifetime
    {
        protected override void Install(ContainerInstaller installer)
        {
            base.Install(installer);
            installer.Install<InputSampleEventInstaller>();
        }

        protected override void Register(ComponentRegister register)
        {
            base.Register(register);
            register.ComponentInChild<InputSampleBridge>();
            register.ComponentInChild<InputSampleConsumer>();
        }
    }
}
```

```csharp
// InputSampleConsumer.cs (attached to a component of the same Mold or of a child scope)
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;

namespace DIecast.Samples.InputSample
{
    public class InputSampleConsumer : MonoBehaviour, ISubscriberComponent
    {
        EventPort<ConfirmInputEvent> confirmEvents;
        EventPort<MoveInputEvent> moveEvents;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out confirmEvents);
            resolver.Inject(out moveEvents);
        }

        public void Subscribe(SubscriptionContext context)
        {
            confirmEvents
                .Where(evt => evt.Phase == InputPhase.Performed)
                .Subscribe(_ => Debug.Log("Confirm performed"))
                .AddTo(context.Lifetime);

            moveEvents
                .Subscribe(evt => Debug.Log($"Move ({evt.Phase}): {evt.Value}"))
                .AddTo(context.Lifetime);
        }
    }
}
```

---

## 3. Generating Code from `.inputactions`

The three files above (`Events` / `Bridge` / `Lifetime`) can be generated automatically by selecting a `.inputactions` asset and running **Assets > SPELs-DIecast > Generate Input Events** (it also supports automatic regeneration on save. In `1.1.1+`, the generator overwrites only files it marked as its own, and when a handwritten file conflicts, it prints a warning and does not overwrite).

| Action Type | `expectedControlType` | The event `record` generated |
|---|---|---|
| `Button` | Any | `(InputPhase Phase)` |
| `Value` | `Axis` / `Integer` / `Vector2` / `Vector3` | `(InputPhase Phase, float / int / Vector2 / Vector3 Value)` |
| `PassThrough` / others | Anything other than the above | Not generated (a warning is printed; `Publish` manually if needed) |

::: warning Watch out for namespace conflicts
If you end the namespace of your own scripts with `InputSystem` (for example `MyApp.InputSystem`), C# resolves `InputSystem` as your namespace instead of Unity's `InputSystem` class, and you get a compile error (use something like `InputSample`, as in the examples).
:::
