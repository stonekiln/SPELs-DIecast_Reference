---
title: Events & EventHub（型付きイベント通信とHub検査）
description: EventPort<T>（単方向）と EventExchanger<TReq, TRes>（要求・応答）の使い分け、[EventHub] による一括登録と検査条件、IsExternalInit の注意。
---

# Events & EventHub（型付きイベント通信とHub検査）

`DIecast.Events` は、個体スコープごとに独立した型付きイベント通信を提供します。

| パターン | 使う型 | 向いている場面 |
|---|---|---|
| **単方向通知** | `EventPort<T>`（`T : EventObject`） | 状態変化・ボタン押下・終了要求など、送りっぱなしの通知 |
| **要求・応答** | `EventExchanger<TReq, TRes>` | 在庫確認・計算依頼など、要求に対する結果を受け取りたいとき |
| **複数ポートの集約** | `[EventHub]` 付与クラス / `record` | 関連する 2 つ以上の `EventPort` や下位 Hub を 1 行でまとめて登録・注入したいとき |

---

## 1. 単方向通知：`EventObject` と `EventPort<T>`

すべてのイベントは `EventObject` を継承する `record` として定義します（※`record` は値等価性を持ちますが、内部に `List<T>` 等の参照型メンバーを持たせると内容自体は可変になり得るため、イベントには不変値を持たせることを推奨します）。

::: tip C# `record` と `IsExternalInit` の重複エラー注意
`DIecast.Runtime` は `System.Runtime.CompilerServices.IsExternalInit` を同梱しているため、通常は自前定義なしで `record` を使えます。ただし、**プロジェクト内や他パッケージに同名の `public` 定義がすでにあるとコンパイル競合（`CS0433` 等）が起きる**ため、競合時はプロジェクト側の重複定義を削除してください。
:::

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;
using VContainer;
using VContainer.Unity;

namespace MyApp.Counters
{
    public sealed record CountChangedEvent(int CurrentValue) : EventObject;

    public sealed class CounterEventInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEvent<CountChangedEvent>();
        }
    }

    public sealed class CounterLogListener : MonoBehaviour, ISubscriberComponent
    {
        EventPort<CountChangedEvent> countChanged;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out countChanged);
        }

        public void Subscribe(SubscriptionContext context)
        {
            countChanged
                .Where(evt => evt.CurrentValue > 0)
                .Subscribe(evt => Debug.Log($"Count updated: {evt.CurrentValue}"))
                .AddTo(context.Lifetime);
        }

        public void EmitSample(int nextValue)
        {
            countChanged.OnNext(new CountChangedEvent(nextValue));
        }
    }
}
```

- **個体スコープ分離**: 個体の `LifetimeObject` へ登録した `EventPort<T>` はその個体のコンテナごとに独立生成されるため、同じ `Mold` から複数個体を生成しても互いに混線しません。
- **親子スコープ間通信**: 親スコープへ登録した `EventPort<T>` は子スコープの部品からもそのまま注入できます。

---

## 2. 要求・応答：`EventExchanger<TReq, TRes>` と `Switch`

`RequestEvent` と `ResponseEvent` を対にした `EventExchanger<TReq, TRes>` を使うと、要求と応答の 2 ポートを `builder.RegisterEventHub<EventExchanger<TReq, TRes>>()` の 1 行で登録できます。

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;
using VContainer;
using VContainer.Unity;

namespace MyApp.Validation
{
    public sealed record QuotaCheckRequest(int RequestId, int RequestedAmount) : RequestEvent;
    public sealed record QuotaCheckResponse(int RequestId, bool Approved, int Remaining) : ResponseEvent;

    public sealed class QuotaInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEventHub<EventExchanger<QuotaCheckRequest, QuotaCheckResponse>>();
        }
    }

    // 応答側: Subscribe で Request を購読して Response を返す
    public sealed class QuotaServiceComponent : MonoBehaviour, ISubscriberComponent
    {
        [SerializeField] int limit = 10;
        EventExchanger<QuotaCheckRequest, QuotaCheckResponse> quotaExchanger;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out quotaExchanger);
        }

        public void Subscribe(SubscriptionContext context)
        {
            quotaExchanger
                .AsObservable()
                .Subscribe(req =>
                {
                    bool ok = req.RequestedAmount <= limit;
                    int rem = ok ? limit - req.RequestedAmount : limit;
                    return new QuotaCheckResponse(req.RequestId, ok, rem);
                })
                .AddTo(context.Lifetime);
        }
    }

    // 要求側: Response を購読しておき、Subscribed 以降（応答側も購読済み）に Request を発行する
    public sealed class QuotaRequesterComponent : MonoBehaviour, ISubscriberComponent
    {
        EventExchanger<QuotaCheckRequest, QuotaCheckResponse> quotaExchanger;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out quotaExchanger);
        }

        public void Subscribe(SubscriptionContext context)
        {
            quotaExchanger.Response
                .Subscribe(res => Debug.Log($"Id={res.RequestId}, Approved={res.Approved}, Remaining={res.Remaining}"))
                .AddTo(context.Lifetime);

            context.Subscribed.Subscribe(() =>
            {
                quotaExchanger.Request.OnNext(new QuotaCheckRequest(1, 4));
            });
        }
    }
}
```

::: warning `EventExchanger` の共有ポート契約（複数要求・並行呼び出し時の注意）
- `Request` と `Response` は同一スコープ内の**共有ポート**であり、呼び出し元と応答の 1 対 1 の自動対応付けは組み込まれていません。
- 複数の要求元が並行して使う場合は、上の例のように **`RequestId` 等の相関 ID をイベントへ含めて応答側で返す**設計にしてください。
- 応答側が購読していない状態で `Request.OnNext` を呼んでも例外にならず応答が返らないだけになります。初期要求は必ず `context.Subscribed` 以降に発行してください。
:::

### R3 演算子を挟む `Switch` 拡張メソッド

要求ストリームをフィルタリングしてから応答へ流す場合は `EventBusExtensions.Switch` を使います。

```csharp
quotaExchanger.Request
    .Where(req => req.RequestedAmount > 0)
    .Switch(quotaExchanger.Response)
    .Subscribe(req =>
    {
        bool ok = req.RequestedAmount <= limit;
        int rem = ok ? limit - req.RequestedAmount : limit;
        return new QuotaCheckResponse(req.RequestId, ok, rem);
    })
    .AddTo(context.Lifetime);
```

---

## 3. ポートが増えたら `[EventHub]` で束ねる

関連する 2 つ以上の `EventPort<T>` や下位 `[EventHub]` を 1 つのクラス / `record` にまとめ、`[EventHub]` を付けて `builder.RegisterEventHub<THub>()` で一括登録できます。

```csharp
using DIecast.Events;
using VContainer;
using VContainer.Unity;

namespace MyApp.DocumentEditor
{
    public sealed record DocumentSavedEvent(string Path) : EventObject;
    public sealed record DocumentDirtyChangedEvent(bool IsDirty) : EventObject;
    public sealed record ExportRequest(string Format) : RequestEvent;
    public sealed record ExportResponse(bool Succeeded) : ResponseEvent;

    [EventHub]
    public sealed record DocumentEventHub(
        EventPort<DocumentSavedEvent> Saved,
        EventPort<DocumentDirtyChangedEvent> DirtyChanged,
        EventExchanger<ExportRequest, ExportResponse> Export);

    public sealed class DocumentEventInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            // Saved, DirtyChanged, Export (Request/Response 含む) を一括検証・登録
            builder.RegisterEventHub<DocumentEventHub>();
        }
    }
}
```

### `[EventHub]` でエラーになる条件

検査は **①型構造・循環・深さ上限の検査**（登録時と Player ビルド時の `link.xml` 生成時の両方で実施）と、**②同一 `IContainerBuilder` 内の寿命競合検査**（`RegisterEventHub` 呼び出し時のみ、その Builder の登録状態に対して実施）に分かれています。異常がある場合は部分登録せず例外で中断します。

```mermaid
flowchart TB
    Start["RegisterEventHub&lt;THub&gt;()"]
    Struct["1. 型構造・循環・深さ検査\n(ビルド時にも実施)"]
    Life["2. Builder 単位の寿命整合・冪等重複排除\n(登録時のみ実施)"]
    Commit["3. 一括コンテナ登録\n(異常時は1件も登録せず中断)"]

    Start --> Struct --> Life --> Commit
```

| 項目 | エラーになる条件 |
|---|---|
| **対象型** | `abstract` クラス、または `[Inject]` コンストラクタが 2 つ以上ある場合。 |
| **最小束ね数** | 選択コンストラクタと `[Inject]` メソッドの **合計引数が 1 つ以下** の場合（1 ポートだけなら `RegisterEvent<T>()` を使う）。 |
| **引数の型** | `EventPort<T>` と別 `[EventHub]` 以外の一般クラスを混ぜた場合。 |
| **循環依存** | `HubA → HubB → HubA` のような循環参照がある場合（依存経路つきで中断）。 |
| **入れ子深さ上限** | **ルートを含めて 8 個の Hub** を超える深さ（経路上に 8 Hub ある状態で次の Hub を訪問）に達した場合（通常の設計では到達しません）。 |
| **寿命（`VContainer.Lifetime`）衝突** | 同一 `IContainerBuilder` 内で同じ `EventPort<T>` / Hub が異なる `Lifetime`（例: `Singleton` と `Transient`）で二重登録された場合。同じ `Lifetime` であれば冪等に重複排除されます。 |
