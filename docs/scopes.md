---
title: Scopes & Ownership（個体DIスコープと破棄責任）
description: DIecast.Scopes でのスコープ定義（Install / Register）、IInjectable による注入、別 Canvas へ移動した UI の LifetimeOwnership.Track 追跡。
---

# Scopes & Ownership（個体DIスコープと破棄責任）

`DIecast.Scopes` では、**「個体ごとの DI 登録（`Install` / `Register`）」「部品への注入（`IInjectable`）」「別 `Canvas` へ移した UI の破棄追跡（`LifetimeOwnership.Track`）」** の 3 つを扱います。

---

## 1. スコープ型を定義する（書くのは `Install` と `Register` の2つ）

利用者が定義するのは `LifetimeObject` を継承したスコープ型クラスです。VContainer 標準の `LifetimeScope` と違い、**`Awake` で勝手に構築されません**（フレームワークが親スコープ・引数・カタログを揃えてから 1 回だけ構築します）。

オーバーライドするのは **`Install`**（イベントや純粋 C# サービスの登録）と **`Register`**（Prefab 内の `MonoBehaviour` の登録）の 2 つだけです。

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
            // Editor で事前保存済みの部品配列から引く（実行時の GetComponentsInChildren なし）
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

## 3. 別 `Canvas` へ移した UI を追跡する（`LifetimeOwnership.Track`）

ツールチップやポップアップを最前面に表示するため、元の個体の `Transform` から切り離して別 `Canvas` 直下へ `SetParent` すると、元の個体が非表示・破棄されたときに移動先の UI だけ取り残される問題が起きます。

`LifetimeOwnership` は各スコープに自動登録されています。移動した（または追加生成した）`GameObject` を `ownership.Track(target)` に渡すと、表示切替と最終破棄が個体本体と同期します。

```mermaid
flowchart TB
    Host["WidgetLifetime (LifetimeObject)\n+ LifetimeOwnership"]
    Body["Widget 本体 GameObject\n(生成時に自動 Track 済)"]
    Popup["別 Canvas へ移した Popup UI\nownership.Track(popupObject)"]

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

        LifetimeOwnership ownership;
        bool tracked;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out ownership);

            // 開始フェーズ中に初回のみ移動して Track 登録する
            if (!tracked && detachedTooltipRoot != null && overlayCanvasTransform != null)
            {
                detachedTooltipRoot.transform.SetParent(overlayCanvasTransform, worldPositionStays: false);
                ownership.Track(detachedTooltipRoot);
                tracked = true;
            }
        }
    }
}
```

### `Track(GameObject)` 呼び出し時の動作契約

1. **呼んだその場で一旦非表示になる**: `Track` を呼んだ時点で `activeSelf == true` のオブジェクトは即座に `SetActive(false)` へ揃えられます。そのため上の例のように**使用開始フェーズ（`Injection` 等）の中で呼ぶ**と、開始完了時（表示有効化フェーズ）に本体と同時に `SetActive(true)` になります（既に Active 中の個体から途中呼び出しした場合は自動で再表示されないため、必要なら呼び出し側で表示制御してください）。重複登録は無視されます。
2. **返却・再利用時の同期**: `PooledFactory` で返却されたときは `SetActive(false)` のみで `Destroy` されず、次回の貸出でそのまま再利用されます。
3. **最終破棄時の `Destroy`**: 非プール `Factory` の終了時、`DestroyRequest` 時、またはプール破棄時に、追跡中の全 `GameObject` が自動的に `Object.Destroy` されます。
