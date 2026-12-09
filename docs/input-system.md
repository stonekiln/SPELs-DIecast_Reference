---
title: Input System Integration（新Input System連携）
description: DIECAST_INPUT_SYSTEM による Action Map 貸出・排他・優先順位・押下フィルタ・UIクリック貫通防止ゲート・イベントコード自動生成の詳細仕様。
---

# Input System Integration（新Input System連携）

SPELs-DIecast は、Unity の新 Input System（`com.unity.inputsystem`）の Action を個体スコープの `EventPort<T>` と貸出期間寿命（`UsageLifetime`）へ安全に橋渡しする拡張連携機能を備えています。

::: info ステータスと有効化条件
- 本機能は `0.4.0` で追加された **実験的（Experimental）機能** です（Unity Editor の Play Mode および仮想デバイス `InputTestFixture` 範囲で検証済み）。
- プロジェクトに `com.unity.inputsystem`（`1.0.0` 以降）が導入されている場合のみ、`.asmdef` の `versionDefines` によって **`DIECAST_INPUT_SYSTEM`** シンボルが自動定義されてコンパイルされます。UI クリック貫通防止ゲートはさらに `com.unity.ugui`（`1.0.0` 以降、**`DIECAST_UGUI`**）が存在する場合に有効になります。
:::

---

## アセンブリ構成と公開型一覧（名前空間: `DIecast.Events`）

深さ2公開名前空間の原則に従い、**実行時の Input System 連携の公開型はすべて `DIecast.Events` 名前空間に配置されています**（`using DIecast.Events;` だけで利用できます）。

| アセンブリ | 型名 | 種別 | 役割 |
|---|---|---|---|
| `DIecast.Runtime.InputSystem` | `InputMapLeases` | `sealed class : IDisposable` | `InputActionAsset` を内部複製して保持し、参照カウント共有貸出・排他貸出・優先順位・押下フィルタ・Action 購読を一元管理する中核クラス。 |
| `DIecast.Runtime.InputSystem` | `InputSystemHost` | `sealed class : MonoBehaviour` | Inspector で対象の `InputActionAsset` と `InputMapPriority`（任意）を設定し、`InputMapLeases` を生成・破棄するコンポーネント。 |
| `DIecast.Runtime.InputSystem` | `InputSystemInstaller` | `class : IInstaller` | `InputSystemHost.Leases`（`InputMapLeases`）をスコープの DI コンテナへ `Singleton` 登録するインストーラ。 |
| `DIecast.Runtime.InputSystem` | `InputSystemLifetime` | `class : LifetimeObject` | `InputSystemInstaller` と `InputSystemHost` の登録を済ませた基底スコープ型。生成される `<BaseName>InputLifetime` の親クラスにもなる。 |
| `DIecast.Runtime.InputSystem` | `InputMapRequester` | `sealed class : MonoBehaviour` | Inspector で指定した1つ以上の Map 名を、そのスコープの `UsageLifetime` の間だけ共有または排他（`exclusive`）で借りる部品。 |
| `DIecast.Runtime.InputSystem` | `InputActionBridge` | `static class` | `Publish<TEvent>(leases, action, port, create)` で Action の `Started` / `Performed` / `Canceled` を `EventPort<TEvent>` へ流す橋渡しクラス。 |
| `DIecast.Runtime.InputSystem` | `InputPhase` | `enum` | `Started` / `Performed` / `Canceled` の3位相を表す列挙型。 |
| `DIecast.Runtime.InputSystem` | `InputMapPriority` | `sealed class : ScriptableObject` | 複数 Map が同じ物理キー/ボタンをバインドしている場合の優先順位を **数値ではなく上から順の並び順** で定義するアセット。 |
| `DIecast.Runtime.InputSystem` | `IInputPressFilter` | `interface` | `bool Blocks(InputAction action, InputAction.CallbackContext context)` で押下開始時にその入力を遮断するか判定するフィルタ契約。 |
| `DIecast.Runtime.InputSystem` | `InputLeaseTable` | `sealed class` | 共有参照カウントと排他スタックの状態遷移を管理する貸出テーブル。 |
| `DIecast.Runtime.InputSystem.UI` | `InputUiGate` | `sealed class : MonoBehaviour` | スコープの使用期間中、`UiPressFilter` を `InputMapLeases` に自動登録して UI 上でのクリック貫通を防ぐコンポーネント。 |
| `DIecast.Runtime.InputSystem.UI` | `UiPressFilter` | `sealed class : IInputPressFilter` | `EventSystem.current.RaycastAll` を用いて UI 上で始まったポインター押下を遮断するフィルタ実装。 |

*(Editor 専用の `DIecast.Editor.InputSystem` アセンブリには、`.inputactions` からのコード生成器 `InputEventGenerator` / `InputEventGeneratorMenu`、重複バインド検査 `InputBindingOverlap`、専用 Inspector `InputMapPriorityEditor` が含まれます。)*

---

## 1. `.inputactions` からのイベントコード自動生成

手書きのボイラープレートを減らすため、`.inputactions` アセットからイベント `record`・DI インストーラ・橋渡し `MonoBehaviour`・スコープ型を一括生成できます。

### 手順

1. Project ウィンドウで `.inputactions` アセット（例: `AppControls.inputactions`）を選択します。
2. メニューの **Assets > SPELs-DIecast > Generate Input Events** を実行します。
3. `.inputactions` と同じフォルダに次の3ファイルが生成されます（Prefab へシリアライズする Unity の制約に合わせて1クラス1ファイルで出力されます）。
   - `<名前>InputEvents.cs`: 各 Action に対応する `EventObject` 派生 `record` と `IInstaller`
   - `<名前>InputBridge.cs`: `InputActionBridge.Publish` で各 Action を `EventPort` へ流す `MonoBehaviour`
   - `<名前>InputLifetime.cs`: `InputSystemLifetime` を継承し、上記インストーラと Bridge を登録済みにしたスコープ型
4. 一度生成した後は、`.inputactions` を編集して保存するたびに `InputEventGeneratorPostprocessor` が変更を検知して自動再生成します。

### 自動生成の対象となる Action 型

| Action Type | `expectedControlType` | 生成されるイベント `record` のプロパティ | 扱い |
|---|---|---|---|
| **`Button`** | 任意 | `(InputPhase Phase)` | 自動生成される |
| **`Value`** | `Axis` | `(InputPhase Phase, float Value)` | 自動生成される |
| **`Value`** | `Integer` | `(InputPhase Phase, int Value)` | 自動生成される |
| **`Value`** | `Vector2` | `(InputPhase Phase, Vector2 Value)` | 自動生成される |
| **`Value`** | `Vector3` | `(InputPhase Phase, Vector3 Value)` | 自動生成される |
| **`PassThrough`** / その他 | 上記以外 | 生成しない（Console に警告を表示） | 必要に応じて手動で `InputActionBridge.Publish` を記述する |

::: warning 利用者側の名前空間に関する注意
利用者側のスクリプトの名前空間末尾に `InputSystem`（例: `MyApp.InputSystem`）を使わないでください。C# の名前解決規則により `InputSystem` が `UnityEngine.InputSystem.InputSystem` クラスではなく名前空間として解決され、コンパイルエラーの原因になります（生成コードは自動的に `<RootNamespace>.<BaseName>Input` という名前空間になります）。
:::

---

## 2. Action Map 貸出・排他・優先順位の動作規則

Unity 標準の `InputActionMap.Enable()` / `Disable()` を複数画面から直接呼び合うと、「片方のポップアップを閉じた瞬間にまだ開いている別画面の入力まで無効化される」「メニューを開いた瞬間に押しっぱなしだったキーがメニュー側で誤発火する」といった競合が起きます。

`InputMapLeases` は元の `InputActionAsset` を **`Instantiate` で内部複製して EventSystem 等との状態共有を切り離したうえで**、以下の規則で安全に制御します。

```mermaid
flowchart TB
    subgraph ScopeTree["親子スコープによる入力の階層管理"]
        InputRoot["親: Input Mold (InputSystemLifetime)\nInputSystemHost + InputBridge + InputUiGate"]
        MainView["子1: メイン画面 Mold\nInputMapRequester (Maps: Navigation)"]
        ModalDialog["子2: モーダルダイアログ Mold\nInputMapRequester (Maps: Dialog, Exclusive = ON)"]
    end

    InputRoot --> MainView
    InputRoot --> ModalDialog
```

1. **参照カウントによる共有貸出（`Acquire`）**:
   - 複数のスコープが同じ Map を共有で借りることができ、最後の1件が返却（`UsageLifetime` 破棄）されたときに初めて Map が Disable されます。
2. **スタック方式の排他貸出（`AcquireExclusive` / `InputMapRequester` の `exclusive`）**:
   - ポーズ画面やモーダルダイアログが `exclusive = true` で Map を借りている間は、**最後に排他で借りた1つの Map だけが有効** になり、既存の共有 Map や下位の排他 Map はすべて一時停止します。モーダルが終了して貸出が破棄されると、直前の有効状態へ自動復帰します。
3. **並び順ベースの優先順位（`InputMapPriority`）**:
   - Project ウィンドウの **Create > SPELs-DIecast > Input Map Priority** でアセットを作成し、`InputActionAsset` を指定して Map を上から優先順に並べ、`InputSystemHost` に設定します（Inspector 上で同一バインドを持つ Map ペアが自動可視化されます）。
   - 複数の共有 Map が同時に有効なとき、**同じ物理コントロール（例: `<Keyboard>/enter`）をバインドしている Map 同士では上位の Map だけに通知が届きます**。重なっていない別のキーは下位の Map にも通常どおり届きます。
4. **押下持ち主の固定と初期押しっぱなし通知の除去**:
   - 押下の持ち主は **押した瞬間に1回だけ判定され、離す（`Canceled`）まで変わりません**。また `Canceled` はその押下の `Started` / `Performed` を実際に受け取った購読者にだけ届きます。
   - Map が Enable される前からすでに押されていたコントロール（`control.IsActuated()`）の初期通知はコントロール単位で自動破棄されるため、画面切り替え直後の暴発を防ぎます（切り替え後は一度離して押し直す契約です）。
5. **更新境界の同期と「購読が先・貸出が後」の解除順序**:
   - Input System の更新ループ中（`onBeforeUpdate`〜`onAfterUpdate`）に発生した貸出変更は更新完了直後まで遅延適用されます。
   - `InputMapRequester` は第5フェーズ（`Subscribe`）で全部品の `InputActionBridge.Publish` 購読が登録された後の **第6フェーズ（`context.Subscribed`）で Map 貸出を取得** します。`UsageLifetime` は登録順（FIFO）に破棄されるため、終了時は **「橋渡し購読の解除 → Map の Disable」** の順が保証され、終了処理中の部品へ Disable 由来の `Canceled` が誤配信されません。

---

## 3. UI クリック貫通防止ゲート（`InputUiGate` / `UiPressFilter`）

Action Map にマウスの左クリックやタップをバインドしている場合、画面上の uGUI ボタンを押したクリックが背後の Action Map にも貫通して反応してしまう問題があります。

`InputSystemHost` を持つスコープ（または子スコープ）の `GameObject` に **`InputUiGate`** コンポーネントをアタッチするだけで、この貫通を防止できます。

- **同一フレーム即時判定**: `EventSystem.IsPointerOverGameObject()` の1フレーム遅延を避けるため、押下発生時点のポインター座標で `EventSystem.current.RaycastAll` を直接実行します。
- **`onlyInteractive` 設定（既定: `true`）**:
  - `true`（既定）: ヒットした UI 階層に `IPointerClickHandler`・`IPointerDownHandler`・`IBeginDragHandler` のいずれかが存在する場合（ボタン・トグル・スライダー・ドラッグ要素など）のみ遮断します。装飾用の透明パネルや背景テキスト上でのクリックは遮断しません。
  - `false`: レイキャストにヒットするすべての UI 要素上でポインター押下を遮断します。
- **非ポインター入力の非干渉**: キーボードやゲームパッドのボタン入力は `Pointer` デバイスではないため、`InputUiGate` によって遮断されません。

---

## 4. 最小構成サンプル（手動定義・橋渡し・購読）

Package Manager の **Samples > InputSystem** と同じ構成の最小コード例です。

### イベント定義とインストーラ（`InputEvents.cs`）

```csharp
using DIecast.Events;
using UnityEngine;
using VContainer;
using VContainer.Unity;

namespace MyApp.SampleInput
{
    public record ConfirmInputEvent(InputPhase Phase) : EventObject;
    public record MoveInputEvent(InputPhase Phase, Vector2 Value) : EventObject;

    public class SampleInputEventInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEvent<ConfirmInputEvent>();
            builder.RegisterEvent<MoveInputEvent>();
        }
    }
}
```

### Action から `EventPort` への橋渡し（`SampleInputBridge.cs`）

`InputAction.CallbackContext` はコールバック実行中のみ有効な構造体のため、`ReadValue<Vector2>()` などの値読み取りは必ず `create` ラムダの中で行って `record` にコピーします。

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;

namespace MyApp.SampleInput
{
    public class SampleInputBridge : MonoBehaviour, ISubscriberComponent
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
            InputActionBridge.Publish(
                leases,
                leases.Find("Navigation/Confirm"),
                confirmEvents,
                (phase, _) => new ConfirmInputEvent(phase)).AddTo(context.Lifetime);

            InputActionBridge.Publish(
                leases,
                leases.Find("Navigation/Move"),
                moveEvents,
                (phase, input) => new MoveInputEvent(phase, input.ReadValue<Vector2>())).AddTo(context.Lifetime);
        }
    }
}
```

### スコープ型と購読側コンポーネント（`SampleInputLifetime.cs` / `SampleInputConsumer.cs`）

`InputSystemLifetime` を継承する場合は、必ず `base.Install(installer)` と `base.Register(register)` を呼び出します。

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;

namespace MyApp.SampleInput
{
    public class SampleInputLifetime : InputSystemLifetime
    {
        protected override void Install(ContainerInstaller installer)
        {
            base.Install(installer);
            installer.Install<SampleInputEventInstaller>();
        }

        protected override void Register(ComponentRegister register)
        {
            base.Register(register);
            register.ComponentInChild<SampleInputBridge>();
            register.ComponentInChild<SampleInputConsumer>();
        }
    }

    public class SampleInputConsumer : MonoBehaviour, ISubscriberComponent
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
            // 受信側は Input System の API に一切依存せず、純粋な EventPort と R3 演算子だけで記述できる
            confirmEvents
                .Where(evt => evt.Phase == InputPhase.Performed)
                .Subscribe(_ => Debug.Log("Confirmed!"))
                .AddTo(context.Lifetime);

            moveEvents
                .Subscribe(evt => Debug.Log($"Move ({evt.Phase}): {evt.Value}"))
                .AddTo(context.Lifetime);
        }
    }
}
```
