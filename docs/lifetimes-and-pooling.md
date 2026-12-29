---
title: Lifetimes & Pooling（段階同期ライフサイクルと再利用）
description: 7段階同期開始と 1.1.0+ の Awake 実行時期、EndRequest vs DestroyRequest、プール再利用と親子返却契約、動く完全例。
---

# Lifetimes & Pooling（段階同期ライフサイクルと再利用）

`DIecast.Lifetimes` は、スコープ内の全部品を決まった順序で同期初期化し、プール再利用時には `GameObject` と固定 DI コンテナを保持したまま「1 回の貸出期間（`UsageLifetime`）」と引数だけを差し替えて再利用するための機能群です。

---

## 1. 1回の使用開始で何が起きるか（7段階同期＋`Awake` の位置）

Unity 標準の `Awake` / `OnEnable` / `Start` はオブジェクトごとに個別に走るため、初期化順の競合や初期イベントの取りこぼしが起きやすくなります。SPELs-DIecast は全対象部品をフェーズごとに横並びで進め、準備が整った最後に `SetActive(true)` します。

```mermaid
flowchart TB
    G1["1. 注入フェーズ\nInjection → Injected\n(依存・引数・期間Hubを受け取る)"]
    G2["2. 表示・購読フェーズ\nUpdateView → UpdatedView → Subscribe → Subscribed\n(非表示のまま表示反映と購読登録を完了)"]
    G3["3. 表示有効化\nSetActive(true)\n(1.1.0+ 新規Moldはここで初回 Awake)"]

    G1 --> G2 --> G3
```

| 順序 | フェーズ | 実行内容と使い分け |
|---:|---|---|
| **1** | **`IInjectable.Injection`** | 全 `IInjectable` へ依存サービス・`EventPort`・今回の `[MoldArgument]`・期間専用 `LifecycleEventHub` を注入する。 |
| **2** | **`resolver.Injected`** | 全部品の `Injection` 完了直後に発火。他部品の注入完了を前提とする内部状態の組み立てに使う。 |
| **3** | **`UpdateView` / `ViewBinding`** | 非表示のまま UI テキストや見た目を今回の値へ更新する（`IViewUpdatable` または `IViewBindable`）。 |
| **4** | **`context.UpdatedView`** | 全 View 更新完了直後に発火（`ViewBinding.Of(..., updated: ...)` もここ）。レイアウト再計算などに使う。 |
| **5** | **`IUsageSubscriber.Subscribe`** | R3 購読を `.AddTo(context.Lifetime)` で登録する。完了後に `SpawnRequest` の実行が解禁される。 |
| **6** | **`context.Subscribed`** | スコープ内の全 `IUsageSubscriber` の購読登録が終わった直後に発火。ここで初期イベントを `OnNext` すると、登録済みの購読者へ漏れなく届く（`InputMapRequester` の Map 貸出もここで開始）。 |
| **7** | **表示有効化（`SetActive(true)`）** | 追跡中の `GameObject` 群を表示し、使用中状態へ遷移する。 |

### `1.1.0+` での `Awake` / `OnEnable` の実行タイミング

`1.1.0` から新規生成 Mold は非 active で生成されるようになり、**`Awake` の位置が変わりました**。

| 状況 | `Awake` | `OnEnable` | 注意点 |
|---|---|---|---|
| **新規生成 Mold（初回）** | **第7フェーズ（表示有効化時）に 1 回だけ実行** | 第7フェーズで 1 回実行 | `Injection`・`UpdateView`・`Subscribe` より後に走るため、依存準備を `Awake` だけに置かないこと。 |
| **プールからの再貸出（2回目以降）** | **再実行されない** | 第7フェーズで毎回実行 | 毎回初期化したい処理は `Injection` / `UpdateView` / `Subscribe` に書く。 |
| **開始途中で `Fail` または例外発生** | **呼ばれない**（`OnDestroy` も呼ばれない） | 呼ばれない | プール対象であってもプールへ戻さず `Destroy` される。 |

---

## 2. 使用終了：`EndRequest` vs `DestroyRequest`

個体を終えるときは `Object.Destroy()` を直接呼ばず、スコープの `LifecycleEventHub` へ要求イベントを送ります。

| 要求イベント | 送信先 | `PooledFactory` 生成個体 | `Factory` 生成 / シーン配置 Mold |
|---|---|---|---|
| **`new EndRequest()`** | `hub.End.OnNext(...)` | 後始末して**プールへ返却**（待機数が `maxRetained` 上限に達していれば破棄） | 後始末して **`Destroy`** |
| **`new DestroyRequest()`** | `hub.Destroy.OnNext(...)` | プールへ戻さず**強制 `Destroy`** | 後始末して **`Destroy`** |

### 終了時に起きること（3ステップ要約）

1. **子スコープ終了 → `UsageLifetime` 破棄**: 所有する子スコープを先に終わらせたあと、`.AddTo(context.Lifetime)` へ登録された全購読を登録順（FIFO）に解除し、`context.Lifetime.Token` をキャンセルする。
2. **`IReleasable.Release()`（逆順）→ 非表示化**: `IReleasable` 実装部品の後始末を登録の逆順で呼び、`SetActive(false)` にする。
3. **旧期間 Hub の完了化 → 引数参照のクリア**: その貸出期間の `LifecycleEventHub` を `OnCompleted()` で閉じ、引数参照を初期化してからプール待機（または破棄）へ移る。

::: warning 遅延処理（タイマー・非同期）とプール再利用の注意
- 返却後に遅れて発火する処理は、必ず `context.Lifetime.Token` でキャンセルするか、使用開始時の `LifecycleEventHub` をローカル変数へキャプチャして使ってください。
- 可変フィールド（`this.lifecycleHub`）を遅延コールバック内から読むと、再貸出後の新しい Hub へ誤って `EndRequest` を送る恐れがあります。
:::

---

## 3. プーリングで省ける処理と親子返却契約

`PooledFactory<TDelegate>` は待機中の個体がある限り、**2 回目以降の貸出で `GameObject` の `Instantiate` と VContainer の `Build()` をやり直さず**、引数と `UsageLifetime` を差し替えて開始フェーズだけを再実行します（待機個体が空の場合は新規生成され、`maxRetained` は待機個体の上限です）。

### 親個体がプール対象であるときの子の扱い

| 子の生成手段 | 親が `EndRequest` でプールへ戻るとき | 親が次回再貸出されたとき |
|---|---|---|
| 子を **`PooledFactory<...>`** で生成 | 親の終了の先頭で子も終了し、**子は親が持つ子専用プールへ返却**される | 子は自動で復活しない。親が改めて `Spawn` を呼び直す（子プールから再利用） |
| 子を **`Factory<...>`** で生成 | 親の終了の先頭で子も終了し、**子は `Destroy`** される | 親が改めて `Spawn` を呼び直して新規生成する |

※親の終了時に子の後始末で例外が発生した場合、不整合な状態を引き継がないよう親もプールへ戻さず `Destroy` されます。

### まとめて終える・先に作る（`1.4.0+`）

- `pool.EndAll()` は、呼んだ時点で貸し出し中の個体の使用をまとめて終えます（個体はプールへ戻ります）。終える途中で新しく貸し出した個体は対象にしません。
- `pool.Prewarm(count)` は、貸し出し中と待機の合計が `count` になるまで、待機個体を先に作ります。作るのはコンテナの構築までで、`Injection`・`Subscribe`・表示と `Awake` は最初に使うときです。`count` は `maxRetained` 以下にします（超えると [`SPELS0118`](/errors#spels0118)）。
- 個体の数は `ActiveCount`（貸出中）と `IdleCount`（待機中）で確認できます。

---

## 4. 動く 1 セット：プール再利用対応コンポーネント

`Assets/DIecastMolds/UI/StatusBadge.prefab`（`MoldMetadata` で `StatusBadgeLifetime` を選択、子に `StatusBadgeComponent` と `Button` を配置）と、それを貸し出す `StatusBadgeSpawner` の完結例です。

```csharp
// StatusBadgeTypes.cs
using System;
using DIecast.Events;
using VContainer;
using VContainer.Unity;

namespace MyApp.StatusBadges
{
    [Serializable]
    public struct BadgeParameter
    {
        public string Label;
        public int InitialCount;
    }

    public sealed record BadgeCloseClickedEvent : EventObject;

    public sealed class StatusBadgeInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEvent<BadgeCloseClickedEvent>();
        }
    }
}
```

```csharp
// StatusBadgeLifetime.cs
using DIecast.Prefabs;
using DIecast.Scopes;

namespace MyApp.StatusBadges
{
    [MoldArgument(typeof(BadgeParameter))]
    public sealed class StatusBadgeLifetime : LifetimeObject
    {
        protected override void Install(ContainerInstaller installer)
        {
            installer.Install<StatusBadgeInstaller>();
        }

        protected override void Register(ComponentRegister register)
        {
            register.ComponentInChild<StatusBadgeComponent>();
        }
    }
}
```

```csharp
// StatusBadgeComponent.cs
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;
using UnityEngine.UI;

namespace MyApp.StatusBadges
{
    public sealed class StatusBadgeComponent : MonoBehaviour, IInjectable, IViewBindable, IUsageSubscriber, IReleasable
    {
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
                // TMP_Text や任意の UI へ反映する
                Debug.Log($"[Badge] {value.Label} ({value.InitialCount})");
            });

        public void Subscribe(SubscriptionContext context)
        {
            // 今回の貸出専用 Hub をローカル保持して遅延混入を防ぐ
            LifecycleEventHub currentHub = lifecycleHub;

            if (closeButton != null)
            {
                closeButton.onClick.AddListener(OnCloseButtonClicked);
            }

            closeClicked
                .Subscribe(_ => currentHub.End.OnNext(new EndRequest()))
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

```csharp
// StatusBadgeSpawner.cs（シーン等に配置）
using System;
using DIecast.Prefabs;
using UnityEngine;

namespace MyApp.StatusBadges
{
    public sealed class StatusBadgeSpawner : MonoBehaviour, ILifetimeSpawner
    {
        [Mold("UI/StatusBadge")]
        PooledFactory<Action<BadgeParameter>> badgePool;

        public void SpawnConfigure(SpawnerBuilder builder)
        {
            builder.Register().Inject(out badgePool, maxRetained: 16);
        }

        public void Show(string label, int count)
        {
            badgePool.Spawn(new BadgeParameter { Label = label, InitialCount = count });
        }
    }
}
```
