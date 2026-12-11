---
title: Input System Integration（新Input System連携）
description: 画面切替時の共有・排他・優先順位の選び方、Samples~/InputSystem（Gameplay）に準拠した手順、UIクリック貫通防止ゲート、コード自動生成。
---

# Input System Integration（新Input System連携）

Unity の新 Input System（`com.unity.inputsystem`）の Action を個体スコープの `EventPort<T>` と貸出期間寿命（`UsageLifetime`）へ橋渡しする任意連携機能です。公開型はすべて **`using DIecast.Events;`** で利用できます。

::: info ステータスと検証範囲
- 本機能は **実験的（Experimental）機能** です。Unity Editor の Play Mode と仮想デバイス（`InputTestFixture`）の範囲で確認しており、実機ビルド・IL2CPP 環境は未検証です。
- プロジェクトに `com.unity.inputsystem`（`1.0.0+`）が入っていれば自動有効化されます。UI クリック貫通防止ゲート（`InputUiGate`）はさらに `com.unity.ugui`（`1.0.0+`）が必要です。
:::

---

## 1. 画面切替での選び方（共有 / 排他 / 優先順位）

| やりたいこと | 使う設定 | 動き |
|---|---|---|
| **通常画面で複数機能が同じ Map を使う** | `InputMapRequester`（`exclusive` OFF） | 参照カウントで共有貸出。最後の 1 つが終了するまで Map は有効のまま。 |
| **ポーズ・モーダル中だけ背後入力を全部止める** | `InputMapRequester`（`exclusive` ON） | 最後に排他貸出した 1 つの Map だけ有効になり、モーダル終了で直前状態へ自動復帰。 |
| **複数 Map が同時有効だが特定キー（例: Enter）だけ上を優先したい** | `InputMapPriority` アセット（**Create > SPELs-DIecast > Input Map Priority**） | 数値ではなく**上から順の並び順**で優先度を決め、同一キー競合時は上位 Map のみ通知（別キーは下位にも届く）。 |
| **uGUI ボタンのクリックが背後の Action に貫通するのを防ぐ** | `InputUiGate` コンポーネント | ポインター押下時に `EventSystem.current.RaycastAll` で同一フレーム判定し、UI 上のクリックを遮断する。 |

```mermaid
flowchart TB
    InputRoot["親: Input Mold (InputSystemLifetime)\nInputSystemHost + Bridge + InputUiGate"]
    MainView["子1: 通常画面 Mold\nInputMapRequester (共有)"]
    ModalDialog["子2: モーダル Mold\nInputMapRequester (Exclusive = ON)"]

    InputRoot --> MainView
    InputRoot --> ModalDialog
```

### 押下と画面切替の安全ルール
- **押しっぱなし暴発防止**: Map が有効になる前から押されていたキー／ボタンの初期通知は自動破棄されます（切り替え後は一度離して押し直す仕様）。
- **押下持ち主の固定**: 押した瞬間に受け取った購読者へ `Canceled` まで届き、終了時は「橋渡し購読の解除 → Map の Disable」の順で片付きます。
- **`InputUiGate` の適用条件**: シーンに `EventSystem`（uGUI）が必要で、遮断対象は `Pointer` デバイス入力のみです（キーボードやゲームパッド入力は遮断しません）。既定の `onlyInteractive = true` ではボタン等の操作可能 UI 上の押下のみ遮断し、背景パネル等は通します。

---

## 2. 最小サンプルを動かす（`Samples~/InputSystem` 準拠）

同梱の **InputSystem** サンプル（Map 名: **`Gameplay`**、Action: `Confirm` / `Move`）をそのまま動かす手順です。

1. Package Manager の SPELs-DIecast から **Samples > InputSystem > Import** を実行します。
2. Mold フォルダ（既定 `Assets/DIecastMolds`）に `Samples/Input.prefab` を作り、ルートの `MoldMetadata` のスコープ型で `InputSampleLifetime` を選びます。
3. 子の GameObject に次を付けます：
   - **`InputSystemHost`**: Action 資産に `SampleInput.inputactions` を設定（Map が 1 つだけなら Priority は空でよい）。
   - **`InputMapRequester`**: `Maps` に **`Gameplay`** を追加。
   - **`InputSampleBridge`** と **`InputSampleConsumer`**（実際のゲームでは Consumer を子スコープ側へ置けます）。
4. Prefab をシーンに配置して Play し、Game ビューをクリックして Enter・WASD・パッドを操作すると、Console に `Confirm ...` / `Move ...` が出力されます。

### 同梱サンプルのコード（`InputSampleBridge.cs` / `InputSampleLifetime.cs` / `InputSampleConsumer.cs`）

> `InputAction.CallbackContext` はコールバック中のみ有効な構造体のため、`ReadValue<Vector2>()` は必ずラムダ内で読んで `record` にコピーします。また、`InputSystemLifetime` を継承する場合は `base.Install` / `base.Register` を必ず呼んでください。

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
// InputSampleBridge.cs（Prefab の子にアタッチ）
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
// InputSampleLifetime.cs（Prefab ルートの MoldMetadata で選択）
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
// InputSampleConsumer.cs（同じ Mold または子スコープの部品にアタッチ）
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

## 3. `.inputactions` からのコード自動生成

上の `Events` / `Bridge` / `Lifetime` の 3 ファイルは、`.inputactions` アセットを選択して **Assets > SPELs-DIecast > Generate Input Events** を実行すると自動生成できます（保存時の自動再生成にも対応。`1.1.1+` では生成器が書いた印のあるファイルのみ上書きし、手書きファイルとの衝突時は警告を出して上書きしません）。

| Action Type | `expectedControlType` | 生成されるイベント `record` |
|---|---|---|
| `Button` | 任意 | `(InputPhase Phase)` |
| `Value` | `Axis` / `Integer` / `Vector2` / `Vector3` | `(InputPhase Phase, float / int / Vector2 / Vector3 Value)` |
| `PassThrough` / その他 | 上記以外 | 生成しない（警告出力・必要なら手動で `Publish`） |

::: warning 名前空間の衝突に注意
利用者スクリプトの名前空間末尾に `InputSystem`（例: `MyApp.InputSystem`）を付けると、C# が Unity の `InputSystem` クラスではなく名前空間として解決してコンパイルエラーになります（例のように `InputSample` 等を使ってください）。
:::
