---
title: Lifetimes & Pooling（段階同期ライフサイクルと再利用）
description: DIecast.Lifetimes の 7段階同期開始フェーズ、UsageLifetime、LifetimePool、EndRequest vs DestroyRequest、親子スコープ返却契約の詳細仕様。
---

# Lifetimes & Pooling（段階同期ライフサイクルと再利用）

`DIecast.Lifetimes` は、スコープ内の全部品を7段階の決定的な順序で同期初期化して初期イベントの取りこぼしを防ぎ、DI コンテナを保持したまま貸出期間寿命（`UsageLifetime`）と期間専用 `LifecycleEventHub` だけを切り替える高速・安全なオブジェクトプーリングを提供する機能群です。

---

## 公開型一覧（`DIecast.Lifetimes`）

| 型名 | 種別 | 役割 |
|---|---|---|
| `UsageLifetime` | `sealed class : IDisposable` | 1回の貸出（使用）期間ごとの寿命を表すトークン（`CancellationToken Token`, `bool IsDisposed`）。終了時に破棄され、紐づく全購読を一括解除する。 |
| `UsageLifetimeExtensions` | `static class` | `IDisposable` リソースや R3 購読を `UsageLifetime` に登録する `.AddTo(context.Lifetime)` 拡張メソッド。 |
| `IViewUpdatable` | `interface` | 第3フェーズ `UpdateView(ViewContext)` で手続き的に表示を更新する部品の契約（`IViewBindable` とは排他）。 |
| `IViewBindable` | `interface` | `ViewBinding View { get; }` を公開し、第3フェーズの表示更新と Editor 表示プレビューの両方に対応する契約。 |
| `ViewBinding` | `abstract class` | `ViewBinding.Of(...)`（1〜3入力）で値の取得元（`source`）と UI 反映処理（`update`）・完了後処理（`updated`）を宣言するクラス。 |
| `IUsageSubscriber` | `interface` | 第5フェーズ `Subscribe(SubscriptionContext)` で使用期間のイベント購読を登録する契約。 |
| `IReleasable` | `interface` | 使用終了時の後始末 `Release()` を受け取る契約（登録の逆順で呼ばれる）。 |
| `IViewUpdater` | `interface` | `IInjectable` + `IViewUpdatable` の複合インターフェース。 |
| `ISubscriberComponent` | `interface` | `IInjectable` + `IUsageSubscriber` の複合インターフェース。 |
| `ISubscribingViewUpdater` | `interface` | `IViewUpdater` + `ISubscriberComponent`（注入・表示更新・購読の3つすべてを行う部品用）。 |
| `ViewContext` | `sealed class` | `UpdateView` に渡される文脈。全 View 更新完了通知 `UpdatedView` と中断 `Fail(Exception)` を持つ。 |
| `SubscriptionContext` | `sealed class` | `Subscribe` に渡される文脈。貸出期間寿命 `Lifetime`（`UsageLifetime`）、全購読完了通知 `Subscribed`、中断 `Fail(Exception)` を持つ。 |
| `EndRequest` | `record : RequestEvent` | 現在の使用期間を通常終了する要求（`PooledFactory` 個体はプールへ返却、それ以外は破棄）。 |
| `DestroyRequest` | `record : RequestEvent` | プール対象であってもプールへ戻さず確実に破棄する強制破棄要求。 |
| `SpawnRequest` | `record : RequestEvent` | 購読確立後に安全に子生成アクション `Action Factory` を実行するための要求イベント。 |
| `LifecycleEventHub` | `record`（`[EventHub]`） | `End`（`EventPort<EndRequest>`）・`Destroy`（`EventPort<DestroyRequest>`）・`Spawn`（`EventPort<SpawnRequest>`）を束ねるスコープ標準 Hub。 |

---

## 1. 7段階の同期開始フェーズ（`LifecycleRunner`）

Unity 標準の `Awake` / `OnEnable` / `Start` はオブジェクトごとに個別に走るため、「部品 A が `Start` で初期イベントを発行したとき、部品 B がまだ購読を開始しておらずイベントを取りこぼす」「注入前の未初期化状態で一瞬画面に描画される」といった順序不具合が起きやすくなります。

SPELs-DIecast の `LifecycleRunner` は、スコープ内の全対象部品を **フェーズ単位で横並びに同期進行** させ、**全準備が整った最後の第7フェーズで初めて `GameObject` を表示有効化（`SetActive(true)`）** します。

```mermaid
flowchart LR
    P1["1. Injection\n全 IInjectable へ依存・引数注入"] --> P2["2. Injected\n全注入完了コールバック発火"]
    P2 --> P3["3. UpdateView / ViewBinding\n全 View の初期表示反映"]
    P3 --> P4["4. UpdatedView\n全表示更新完了コールバック発火"]
    P4 --> P5["5. Subscribe\n全 IUsageSubscriber 購読登録"]
    P5 --> P6["6. Subscribed\n全購読完了・初期通知・Map貸出"]
    P6 --> P7["7. 表示有効化 (SetActive true)\nLifecycleState.Active へ遷移"]
```

| 順序 | フェーズ | 実行内容と使い分け |
|---:|---|---|
| **1** | **`IInjectable.Injection`** | スコープ内の全 `IInjectable` 部品に対して `Injection(InjectableResolver)` を実行し、`EventPort`・サービス・今回の `[MoldArgument]` 引数・期間専用 `LifecycleEventHub` を受け取ります。 |
| **2** | **`resolver.Injected`** | 全部品の `Injection` が終わった直後に1回だけ発火します。他部品への注入完了を前提とする内部状態の組み立てに使います。 |
| **3** | **`UpdateView` / `ViewBinding`** | 全 `IViewUpdatable.UpdateView(ViewContext)` および `IViewBindable.View` を実行し、非表示のまま UI テキストやスプライトを最新値へ更新します。 |
| **4** | **`context.UpdatedView`** | 全部品の初期表示反映が終わった直後に1回だけ発火します（`ViewBinding.Of(..., updated: ...)` もここで呼ばれます）。レイアウト再計算などに適しています。 |
| **5** | **`IUsageSubscriber.Subscribe`** | 全 `IUsageSubscriber.Subscribe(SubscriptionContext)` を実行し、R3 購読を `.AddTo(context.Lifetime)` に登録します。**このフェーズ完了直後から `SpawnRequest` の実行が解禁されます。** |
| **6** | **`context.Subscribed`** | スコープ内の **すべての購読者が待機状態に入った直後** に発火します。ここで初期イベントを `OnNext` 発行すれば、同一スコープ内のどの購読者も100%取りこぼしません（`InputMapRequester` の Map 貸出もここで開始されます）。 |
| **7** | **表示有効化（`SetActive(true)`）** | `LifetimeOwnership` が追跡する視覚 `GameObject` 群を `SetActive(true)` にし、`LifecycleState.Active` へ遷移します。 |

::: tip 起動途中の失敗（`Fail` / 例外）時の安全保証
第1〜第6フェーズの途中で `Fail(exception)` が呼ばれるか未捕捉例外が発生した場合、`LifecycleRunner` は即座に残りの開始フェーズを打ち切り、**たとえ `PooledFactory` 由来の個体であっても不完全な状態のままプールへ戻すことはせず、確実に破棄（`Destroy`）** したうえで例外を送出します。
:::

---

## 2. 使用終了フェーズと `EndRequest` vs `DestroyRequest`

個体の使用を終えるときは、VContainer の `LifetimeScope.Dispose()` や `Object.Destroy()` を外部から直接呼ぶのではなく、スコープに自動登録されている **`LifecycleEventHub`** に終了要求イベントを送ります。これにより、DI コンテナが生存している状態で安全に後始末が走ります。

### 2種類の終了要求（`0.5.0+` 契約）

| 要求イベント | 送信先ポート | `PooledFactory` で生成された個体 | `Factory` 生成個体 / シーン配置 `Mold` |
|---|---|---|---|
| **`new EndRequest()`** | **`hub.End.OnNext(...)`** | 後始末を実行し、**プールへ返却** する（待機数が `maxRetained` に達している場合のみ破棄） | 後始末を実行し、**`Destroy`（破棄）** する |
| **`new DestroyRequest()`** | **`hub.Destroy.OnNext(...)`** | プールへ戻さず、後始末の後に **強制的に `Destroy`（破棄）** する | 後始末を実行し、**`Destroy`（破棄）** する |

> **注意**: `IReleasable.Release()` は終了フェーズでフレームワークから部品へ呼ばれる「後始末コールバック」であり、終了を要求するトリガーは `EndRequest`（`hub.End`）です。両者を混同しないよう `0.5.0` で名称が整理されました。

### 終了フェーズ（`EndUse`）の厳密な実行順序

`EndRequest` または `DestroyRequest`（あるいは親スコープの終了）を受け取ると、開始時とは逆方向に次の順序でクリーンアップが行われます。

```mermaid
flowchart LR
    E1["1. 子スコープの先行終了\n(Pooled子は返却 / 非Pooled子は破棄)"] --> E2["2. UsageLifetime 破棄\n購読一括解除 (FIFO) & Token Cancel"]
    E2 --> E3["3. IReleasable.Release()\n部品登録の逆順で後始末"]
    E3 --> E4["4. 表示無効化\nSetActive(false)"]
    E4 --> E5["5. 期間専用 Hub 完了化\nOnCompleted() で遅延混入遮断"]
    E5 --> E6["6. 引数クリア & 空再注入\nフィールド参照を default へ消去"]
```

1. **所有する全子スコープの先行終了**: 親が購読や状態を消す前に、その親から生成された生存中の子スコープ群をすべて先に終了させます。
2. **`UsageLifetime` の破棄**: `.AddTo(context.Lifetime)` で登録されたすべての購読・`IDisposable` を登録順（FIFO）に解除し、`context.Lifetime.Token`（`CancellationToken`）をキャンセルします。
3. **`IReleasable.Release()` の逆順実行**: `IReleasable` を実装した部品の `Release()` を、登録とは逆順（末尾から先頭へ）で呼び出します。
4. **表示無効化（`SetActive(false)`）**: `LifetimeOwnership` が管理する `GameObject` 群を非表示にします。
5. **期間専用 `LifecycleEventHub` の完了化（遅延コールバック混入遮断）**:
   - 各部品の `Injection` で渡される `LifecycleEventHub` は、実は **その貸出期間専用のラッパーインスタンス** です。
   - 使用終了時にその期間専用 Hub の全ポート（`End` / `Destroy` / `Spawn`）に対して `OnCompleted()` が呼ばれ、旧 `UsageLifetime` との紐づけが切り離されます。
   - これにより、前の貸出期間中に仕掛けられた遅延 Tween や非同期処理が返却後に遅れて `hub.End.OnNext(...)` を呼んでしまっても、**すでに再貸出されて別用途で動いている次の貸出期間を誤って終了させることが物理的に起こりません**。
6. **引数クリアとフィールド参照の消去**: `LifetimeArguments.Clear()` で引数スロットを `default` に戻したあと、プール返却対象の個体には `Injected` を発火させずに `Injection` をもう1回走らせ、部品フィールドが握っていた使用引数への参照を自動的に `null` / `default` で上書きしてからプール待機状態へ戻します。

---

## 3. `LifetimePool` と親子スコープのプーリング契約

### なぜ `LifetimePool` は高速なのか

`PooledFactory<TDelegate>` は Spawner の `GameObject` 上にバインディングごとの独立した `LifetimePool` を保持します。

- **初回貸出時のみ**: `GameObject` の `Instantiate` と VContainer DI コンテナの `Build()` を行います。
- **2回目以降の再貸出時**: 待機中の `LifetimeObject` を取り出し、**`GameObject` 階層と固定 DI コンテナを一切再構築せず**、`LifetimeArguments.Replace(...)` で引数ボックスの中身だけを差し替え、新しい `UsageLifetime` で `LifecycleRunner.Run`（7段階開始フェーズ）を再実行します。

### 親個体がプール対象であるときの子の扱い（親子返却契約）

プールされた親個体（例: リスト行やパネル）が内部に `ILifetimeSpawner` を持ち、さらに子個体（例: アイコンやバッジ）を `Spawn` する場合、親が `EndRequest` でプールへ戻るときに次の契約が適用されます。

| 子個体の生成手段 | 親がプールへ返却されるときの子個体の挙動 | 親が次回再貸出されたとき |
|---|---|---|
| 子を **`PooledFactory<...>`** で生成していた場合 | 親の終了処理の先頭で子にも終了がかかり、**子は（親インスタンスが保持する）子専用のプールへ返却されて待機** する | 子は自動では復活しない。**親が開始フェーズ等で改めて `Spawn` を呼び直す**（子のプールから即座に再利用される） |
| 子を **`Factory<...>`** で生成していた場合 | 親の終了処理の先頭で子にも終了がかかり、**子は `Destroy`（破棄）** される | 親が改めて `Spawn` を呼び直して新規生成する |

::: info 子スコープの後始末失敗時のフェイルセーフ
もし親の終了時にいずれかの子の `Release()` 等で例外が発生した場合、状態不整合を引き継がないよう、親個体もプールへは戻されず自動的に破棄（`Destroy`）されます。
:::

---

## 4. 実装例：プール再利用対応コンポーネントの完全形

注入（`IInjectable`）・初期表示更新（`IViewBindable`）・購読と終了要求（`IUsageSubscriber`）・後始末（`IReleasable`）を組み合わせた、プール再利用に完全対応する汎用部品の例です。

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;
using UnityEngine.UI;

namespace MyApp.StatusBadges
{
    [System.Serializable]
    public struct BadgeParameter
    {
        public string Label;
        public int InitialCount;
    }

    public sealed record BadgeCloseClickedEvent : EventObject;

    public sealed class StatusBadgeComponent : MonoBehaviour, IInjectable, IViewBindable, IUsageSubscriber, IReleasable
    {
        [SerializeField] Text labelText;
        [SerializeField] Button closeButton;

        BadgeParameter parameter;
        EventPort<BadgeCloseClickedEvent> closeClicked;
        LifecycleEventHub lifecycleHub;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out parameter);
            resolver.Inject(out closeClicked);
            resolver.Inject(out lifecycleHub);
        }

        public ViewBinding View => ViewBinding.Of(
            source: () => parameter,
            update: value =>
            {
                if (labelText != null)
                {
                    labelText.text = $"{value.Label} ({value.InitialCount})";
                }
            });

        public void Subscribe(SubscriptionContext context)
        {
            if (closeButton != null)
            {
                closeButton.onClick.AddListener(OnCloseButtonClicked);
            }

            closeClicked
                .Subscribe(_ => lifecycleHub.End.OnNext(new EndRequest()))
                .AddTo(context.Lifetime);
        }

        public void Release()
        {
            if (closeButton != null)
            {
                closeButton.onClick.RemoveListener(OnCloseButtonClicked);
            }
        }

        void OnCloseButtonClicked()
        {
            closeClicked.OnNext(new BadgeCloseClickedEvent());
        }
    }
}
```
