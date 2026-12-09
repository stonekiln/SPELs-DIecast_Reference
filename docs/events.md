---
title: Events & EventHub（型付きイベント通信とHub検査）
description: DIecast.Events の EventObject record、EventPort<T>、EventExchanger<TReq, TRes>、[EventHub] による寿命整合・循環依存検査の詳細仕様。
---

# Events & EventHub（型付きイベント通信とHub検査）

`DIecast.Events` は、個体スコープ単位で分離された不変メッセージ（`EventObject` 派生 `record`）と R3 ストリーム（`EventPort<T>`）による疎結合なイベント通信、要求・応答パターン（`EventExchanger<TReq, TRes>`）、および複数通信路を束ねる `[EventHub]` の静的・登録時検証を提供する機能群です。

---

## 公開型一覧（`DIecast.Events` — コア通信）

| 型名 | 種別 | 役割 |
|---|---|---|
| `EventObject` | `abstract record` | すべてのイベントメッセージの基底 `record`。値の不変性と値等価性を保証する。 |
| `RequestEvent` | `abstract record : EventObject` | 要求イベントの基底 `record`（`EventExchanger` の要求側型制約）。 |
| `ResponseEvent` | `abstract record : EventObject` | 応答イベントの基底 `record`（`EventExchanger` の応答側型制約）。 |
| `EventPort<T>` | `class : Subject<T>` | `T : EventObject` を流す R3 `Subject<T>` ベースの型付き通信路。スコープ単位で独立生成される。 |
| `EventExchanger<TReq, TRes>` | `class`（`[EventHub]`） | `EventPort<TReq>`（`Request`）と `EventPort<TRes>`（`Response`）を対にした要求・応答 Hub。 |
| `EventExchangerObservable<TReq, TRes>` | `class` | `Subscribe(Func<TReq, TRes>)` で要求に対する応答関数を1行で接続するラッパー。 |
| `EventHubAttribute` | `sealed class : Attribute` | 複数の `EventPort<T>` や下位 Hub を束ねるクラス/`record` に付与し、`RegisterEventHub<THub>()` による一括登録と検査を有効化する。 |
| `BuilderExtensions` | `static class` | `IContainerBuilder` に対する `RegisterEvent<TEvent>()` および `RegisterEventHub<THub>()` 拡張メソッド。 |
| `EventBusExtensions` | `static class` | `Observable<TReq>.Switch<TReq, TRes>(Subject<TRes>)` 拡張メソッド。 |

*(※ `com.unity.inputsystem` 導入時に有効化される Input System 連携の公開型も同じく `DIecast.Events` 名前空間に所属します。詳細は **[Input System Integration](/input-system)** を参照してください。)*

---

## 1. `EventObject` record と `EventPort<T>`（単方向通知）

### C# `record` の標準サポート（`IsExternalInit` 同梱）

Unity 標準のクラスライブラリには C# の `record` や `init` アクセサに必要な `System.Runtime.CompilerServices.IsExternalInit` が含まれていませんが、**`DIecast.Runtime` が公開ポリフィルとして `IsExternalInit` を定義しています**。そのため、利用者のプロジェクト側でポリフィルを自前定義することなく、そのまま `record` でイベントを記述できます。

### 定義・登録・送受信の基本パターン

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
    // 1. EventObject を継承する不変 record として定義する
    public sealed record CountChangedEvent(int CurrentValue) : EventObject;

    // 2. IInstaller でスコープに EventPort<CountChangedEvent> を登録する
    public sealed class CounterEventInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEvent<CountChangedEvent>();
        }
    }

    // 3. 送信側・受信側とも EventPort<T> を注入して使う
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

- **個体スコープ分離**: `CounterEventInstaller` をある `Mold` の `LifetimeObject` に `Install` した場合、`EventPort<CountChangedEvent>` はその個体のコンテナごとに独立したインスタンス（既定 `VContainer.Lifetime.Singleton`＝そのスコープ内で1つ）として生成されます。同じ `Mold` から100個の個体を生成しても、他の個体へイベントが漏れることはありません。
- **親子スコープ間通信**: 親スコープに登録した `EventPort<T>` は子スコープの部品からもそのまま `resolver.Inject(out port)` で解決できるため、子から親（または同じ親を持つ兄弟間）への通知にも同じ仕組みを使えます。

---

## 2. `EventExchanger<TReq, TRes>` と `Switch`（要求・応答）

「要求イベントを投げて、応答イベントで計算結果や成否を受け取る」という双方向通信には、要求用の `RequestEvent` と応答用の `ResponseEvent` をペアにした **`EventExchanger<TReq, TRes>`** を使います。

`EventExchanger<TReq, TRes>` 自体に `[EventHub]` 属性が付いているため、`builder.RegisterEventHub<EventExchanger<TReq, TRes>>()` を1行呼ぶだけで、`Request` ポート・`Response` ポート・Exchanger 本体がまとめて登録されます。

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
    public sealed record QuotaCheckRequest(int RequestedAmount) : RequestEvent;
    public sealed record QuotaCheckResponse(bool Approved, int Remaining) : ResponseEvent;

    public sealed class QuotaInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEventHub<EventExchanger<QuotaCheckRequest, QuotaCheckResponse>>();
        }
    }

    // 応答側（ハンドラ）: AsObservable().Subscribe(req => res) で簡潔に応答を返す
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
                    return new QuotaCheckResponse(ok, rem);
                })
                .AddTo(context.Lifetime);
        }
    }

    // 要求側（クライアント）: Response を購読し、Request.OnNext で要求を発行する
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
                .Subscribe(res => Debug.Log($"Approved={res.Approved}, Remaining={res.Remaining}"))
                .AddTo(context.Lifetime);
        }

        public void RequestQuota(int amount)
        {
            quotaExchanger.Request.OnNext(new QuotaCheckRequest(amount));
        }
    }
}
```

### R3 演算子を挟んで応答する `Switch` 拡張メソッド

要求ストリームに対して `Where` などの R3 フィルタリングを行ってから応答ポートへ流したい場合は、`EventBusExtensions.Switch` を使えます。

```csharp
quotaExchanger.Request
    .Where(req => req.RequestedAmount > 0)
    .Switch(quotaExchanger.Response)
    .Subscribe(req => new QuotaCheckResponse(req.RequestedAmount <= limit, limit))
    .AddTo(context.Lifetime);
```

---

## 3. `[EventHub]` による複数通信路の集約と静的・登録時検査

機能が増えると、1つの部品に `EventPort<A>`、`EventPort<B>`、`EventPort<C>`…と個別のポートを何個も注入するコードは煩雑になり、`RegisterEvent` の登録漏れも起きやすくなります。

関連する複数の通信路（2つ以上の `EventPort<T>` または下位の `[EventHub]`）を1つのクラスまたはプライマリコンストラクタ付き `record` にまとめ、**`[EventHub]`** 属性を付けることで、`builder.RegisterEventHub<THub>()` 1行で依存ポートごと一括登録できます。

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

    // EventPort と入れ子の EventHub (EventExchanger) を1つに束ねる
    [EventHub]
    public sealed record DocumentEventHub(
        EventPort<DocumentSavedEvent> Saved,
        EventPort<DocumentDirtyChangedEvent> DirtyChanged,
        EventExchanger<ExportRequest, ExportResponse> Export);

    public sealed class DocumentEventInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            // Saved, DirtyChanged, Export (および Request/Response) がすべて一括で検証・登録される
            builder.RegisterEventHub<DocumentEventHub>();
        }
    }
}
```

### `EventHubRegistrationPlan` と `EventHubMetadata` の検査仕様

`RegisterEventHub<THub>()` の実行時（および Player ビルド時の `EventHubLinkerProcessor` による IL2CPP `link.xml` 生成時）、フレームワークは以下の整合性検査を自動実行し、違反があれば部分登録を行わず即座に例外で中断します。

```mermaid
flowchart LR
    Start["RegisterEventHub&lt;THub&gt;()"] --> Meta["EventHubMetadata 構造検査\n具象型・[Inject]一意・引数2個以上・全引数Port/Hub"]
    Meta --> Plan["EventHubRegistrationPlan DFS走査\n循環依存検出・入れ子深さ上限(8段)検査"]
    Plan --> Life["Lifetime 整合性・冪等重複検査\n同一Builder内の寿命衝突を事前検証"]
    Life --> Commit["一括コンテナ登録\n(異常時は1件も登録せず中断)"]
```

| 検査項目 | 契約・エラーとなる条件 |
|---|---|
| **対象型の要件** | `[EventHub]` が付いた非 `abstract` クラス（`record` クラスを含む）であること。`[Inject]` 付きコンストラクタは高々1つまで。 |
| **最小束ね数（2引数以上）** | 選択されたコンストラクタと基底型を含む `[Inject]` インスタンスメソッドの **合計引数数が2つ以上** であること（1つ以下の場合は単一 `EventPort<T>` を直接使います）。 |
| **注入可能型の制限** | Hub が受け取るすべての引数は **`EventPort<T>` または別の `[EventHub]` 付与クラス** のみ（一般のサービスクラスを Hub に混ぜることはできません）。 |
| **循環依存の検出** | 入れ子 Hub 間に `HubA → HubB → HubA` のような循環参照がある場合、依存経路を含むエラーメッセージを出して中断します。 |
| **入れ子深さ上限** | 入れ子 Hub の階層が **8段以上** に達した場合は異常な構成として中断します。 |
| **寿命（`VContainer.Lifetime`）整合と冪等性** | `[EventHub(Lifetime.Singleton)]`（既定は `Singleton`）で寿命を指定できます。同じ `IContainerBuilder` に対して同一の `EventPort<T>` や Hub が複数経路から登録された場合、**同じ `Lifetime` であれば自動的に重複排除（冪等）** され、**異なる `Lifetime`（例: `Singleton` と `Transient`）が衝突した場合は両方の登録元を示して例外を送出** します。 |
