---
title: Scopes & Ownership（個体DIスコープと破棄責任）
description: DIecast.Scopes でのスコープ定義（Install / Register）、IInjectable による注入、別 Canvas へ移動した UI の IOwnershipTracker による追跡。
---

# Scopes & Ownership（個体DIスコープと破棄責任）

`DIecast.Scopes` では、**「個体ごとの DI 登録（`Install` / `Register`）」「部品への注入（`IInjectable`）」「別 `Canvas` へ移した UI の破棄追跡（`IOwnershipTracker`）」** の 3 つを扱います。

---

## 1. スコープ型を定義する（書くのは `Install` と `Register` の2つ）

利用者が定義するのは `LifetimeObject` を継承したスコープ型クラスです。VContainer 標準の `LifetimeScope` と違い、**`Awake` で勝手に構築されません**（フレームワークが親スコープ・引数・カタログを揃えてから 1 回だけ構築します）。

オーバーライドするのは **`Install`**（イベントや純粋 C# サービスの登録）と **`Register`**（Prefab 内の `MonoBehaviour` の登録）の 2 つだけです。`1.4.0+` では、どちらも必要なときだけ書きます（[自動登録](#auto-registration)）。

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Prefabs;
using DIecast.Scopes;
using UnityEngine;
using VContainer;
using VContainer.Unity;

namespace MyApp.Notifications
{
    public sealed record ToastOption(string Title, float DurationSeconds);
    public record ToastDismissedEvent : EventObject;

    public sealed class ToastInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEvent<ToastDismissedEvent>();
        }
    }

    // 1. スコープ型（Assets/DIecastMolds/UI/Toast.prefab の MoldMetadata で選択する）
    [MoldArgument(typeof(ToastOption))]
    public sealed class ToastLifetime : LifetimeObject
    {
        protected override void Install(ContainerInstaller installer)
        {
            installer.Install<ToastInstaller>();
        }

        protected override void Register(ComponentRegister register)
        {
            register.ComponentInChild<ToastPresenter>();
            register.ComponentInChild<ToastView>();
        }
    }

    // 2. Prefab の子に付ける View 部品（1クラス1ファイルで配置）
    public sealed class ToastView : MonoBehaviour, IInjectable
    {
        ToastOption option;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out option);
        }

        public string CurrentTitle => option?.Title ?? string.Empty;
    }
}
```

- `Register(ComponentRegister)` で指定した型が Prefab 内に存在しない場合は、`InvalidOperationException` が送出されます。
### 部品の自動登録（`1.4.0+`） {#auto-registration}

`Register` を上書きしていないスコープ型（`base.Register` を呼んだ場合を含む）は、ライフサイクル・Factory・Input System の受け口を持つ部品を、その型で自動登録します。自動登録した部品には、VContainer の `[Inject]` も適用されます。親スコープに同じ型の登録があるときは、そのスコープの部品が優先されます。

- 同じ型の部品が 2 つ以上あると、区別できないので登録しません。**Validate Molds** が [`SPELS0119`](/errors#spels0119) で知らせます。
- 登録が自動か手書きかは、`MoldMetadata` の Inspector と Mold catalog ウィンドウで確かめられます。

```csharp
public sealed class BadgeLifetime : LifetimeObject { } // 部品は自動で登録される
```

- シーン起動時には事前生成データから `RootLifetimeScope` が最優先タイミングで自動構築され、シーン直下の `ILifetimeSpawner` と配置 `Mold`（親 → 子）が順に起動します。
- `RootLifetimeScope` は無関係な通常 `MonoBehaviour` へ自動注入しません。また、**`VContainerSettings` の `Root Lifetime Scope` 欄に SPELs の `RootLifetimeScope` を指定しないでください**（既存 VContainer 用の独自 Root がある場合はそれを削除する必要はありません）。

---

## 2. 部品へ依存と引数を受け取る（`IInjectable` / `InjectableResolver`）

スコープ内の `MonoBehaviour` が依存サービス・`EventPort`・生成時引数を受け取るには、`IInjectable`（またはそれを継承する `ISubscriberComponent` / `IViewUpdater` 等）を実装します。

```csharp
using System;
using DIecast.Lifetimes;
using DIecast.Scopes;
using UnityEngine;

namespace MyApp.Notifications
{
    public sealed class ToastPresenter : MonoBehaviour, IInjectable
    {
        ToastOption option;
        ToastView view;
        LifecycleEventHub lifecycleHub;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out option);
            resolver.Inject(out view);
            resolver.Inject(out lifecycleHub);

            if (string.IsNullOrEmpty(option.Title))
            {
                resolver.Fail(new ArgumentException("Title must not be empty."));
                return;
            }

            resolver.Injected.Subscribe(OnAllComponentsInjected);
        }

        void OnAllComponentsInjected()
        {
            // スコープ内の全 IInjectable 部品の Injection が終わった直後に1回だけ呼ばれる
        }
    }
}
```

- **`resolver.Inject<T>(out T value)`**: 自スコープ（または親スコープ）から解決します。`PooledFactory` の再貸出時は毎回新しい引数と期間専用 `LifecycleEventHub` で `Injection` が再実行されます。
- **`resolver.Injected`**: 同一スコープ内の全 `IInjectable.Injection` 完了直後に発火します。
- **`resolver.Fail(Exception)`**: 起動条件を満たせないときに呼ぶと使用開始を中断し、プール対象であってもプールへ戻さず破棄（`Destroy`）したうえで例外を送出します。

---

## 3. 別 `Canvas` へ移した UI を追跡する（`IOwnershipTracker`、`1.3.0+`） {#ownership}

ツールチップやポップアップを最前面に表示するため、元の個体の `Transform` から切り離して別 `Canvas` 直下へ `SetParent` すると、元の個体が非表示・破棄されたときに移動先の UI だけ取り残される問題が起きます。

`IOwnershipTracker` は各スコープに自動登録されています。移動した（または追加生成した）`GameObject` を `tracker.Track(target)` に渡すと、表示切替と最終破棄を個体に預けられます。

```mermaid
flowchart TB
    Host["WidgetLifetime (LifetimeObject)\n+ IOwnershipTracker"]
    Body["Widget 本体 GameObject\n(生成時に自動で預かる)"]
    Popup["別 Canvas へ移した Popup UI\ntracker.Track(popupObject)"]

    Host == "SetActive 同期 & 最終 Destroy" ==> Body
    Host == "SetActive 同期 & 最終 Destroy" ==> Popup
```

```csharp
using DIecast.Scopes;
using UnityEngine;

namespace MyApp.Widgets
{
    public sealed class DetachedTooltipAttachment : MonoBehaviour, IInjectable
    {
        [SerializeField] GameObject detachedTooltipRoot;
        [SerializeField] Transform overlayCanvasTransform;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out IOwnershipTracker tracker);
            if (detachedTooltipRoot == null || overlayCanvasTransform == null) return;

            detachedTooltipRoot.transform.SetParent(overlayCanvasTransform, worldPositionStays: false);
            // 同じ指定で預け直しても何も起きないので、再利用のたびに呼んでよい
            tracker.Track(detachedTooltipRoot);
        }
    }
}
```

### 預ける期間と表示

`Track(target, lifetime, visibility)` の 2 つの指定は省略でき、既定は `OwnedLifetime.Scope` と `OwnedVisibility.Follow` です。

| `OwnedLifetime` | 破棄する時点 |
|---|---|
| `Scope`（既定） | 個体（スコープ）を破棄するとき。プールへ返っても残る |
| `Usage` | 今の使用が終わるとき（プールへの返却を含む）。使用の最中にだけ指定できる（[`SPELS0109`](/errors#spels0109)） |

| `OwnedVisibility` | 個体の表示が変わったとき |
|---|---|
| `Follow`（既定） | 表示で active、非表示で inactive にする |
| `Restore` | 非表示で inactive にし、表示では預けたときの状態へ戻す（閉じたまま始まるポップアップなど） |
| `Manual` | 表示は変えない。破棄だけを任せる |

- 個体がすでに表示中なら、対象はすぐに今の表示へ合わせられます。
- 同じ対象を違う指定で預け直すと例外になります（[`SPELS0110`](/errors#spels0110)）。先に `Untrack` で外してください。
- `Untrack(target)` は預かりを解くだけで、破棄も表示の変更もしません。預かっていなければ `false` を返します。
- 非プール `Factory` の終了時、`DestroyRequest` 時、プール破棄時には、預かっている全対象を `Object.Destroy` します。

### 旧 `LifetimeOwnership` から移る

`LifetimeOwnership` と `LifetimeObject.ChildObjects` は `1.3.0` で非推奨になりました（`2.0.0` で公開をやめます）。`resolver.Inject(out LifetimeOwnership ownership)` は `1.x` のあいだ動き、`ownership.Track(target)` は以前と同じく、**呼んだその場で対象を非 active にして** 次の表示を待ちます。`IOwnershipTracker.Track(target)` は今の表示へ合わせるので、表示中に預けるコードを移すときは、この違いを確かめてください。
