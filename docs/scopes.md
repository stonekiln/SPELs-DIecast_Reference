---
title: Scopes & Ownership（個体DIスコープと破棄責任）
description: DIecast.Scopes の LifetimeObject（明示 Prepare/Build）、MoldSceneBootstrap、InjectableResolver、LifetimeOwnership.Track の詳細仕様。
---

# Scopes & Ownership（個体DIスコープと破棄責任）

`DIecast.Scopes` は、動的に生成・配置される個体ごとの依存解決範囲（DI コンテナスコープ）と、表示階層（`Transform`）から独立した `GameObject` の所有権・破棄責任を管理する機能群です。

---

## 公開型一覧（`DIecast.Scopes`）

| 型名 | 種別 | 役割 |
|---|---|---|
| `LifetimeObject` | `abstract class` | VContainer の `LifetimeScope` を継承する個体単位の DI スコープ基底クラス。`autoRun` を無効化し、フレームワークが `Prepare` 後に明示的に1回だけ `Build` する。 |
| `ContainerInstaller` | `class` | `LifetimeObject.Install` に渡され、`IInstaller`（`new()` 制約付き）をスコープのコンテナへ適用するビルダ。 |
| `ComponentRegister` | `class` | `LifetimeObject.Register` に渡され、事前生成済み `MoldMetadata` からスコープ内の `MonoBehaviour` を階層再走査なしでコンテナへ登録するビルダ。 |
| `IInjectable` | `interface` | 使用開始時の第1フェーズ（`Injection(InjectableResolver)`）で依存オブジェクトや生成時引数を受け取る部品の契約。 |
| `InjectableResolver` | `class` | `Injection` フェーズで依存解決（`Inject<T>(out T)`）、完了通知（`Injected`）、起動中断（`Fail(Exception)`）を提供するリゾルバ。 |
| `LifetimeOwnership` | `sealed class` | スコープが所有する `GameObject` 群の表示切替と最終破棄を追跡するクラス。別 `Canvas` 等へ移動した UI 要素を `Track(GameObject)` で登録できる。 |

*(下位名前空間 `DIecast.Scopes.Roots` には、シーンのルートコンテナを表す `RootLifetimeScope` が配置されています。利用者が直接継承・参照することはありません。)*

---

## 1. `LifetimeObject` と明示的 `Prepare` / `Build`

VContainer 標準の `LifetimeScope` は `Awake()` 時点で自動的にコンテナを構築（`autoRun = true`）しますが、Unity の動的生成では「親スコープ・到達カタログ・生成時引数を外部から確定させた後にビルドしたい」という順序制御が必要です。

`LifetimeObject` は `Awake()` を `protected sealed override` で封印し、内部で **`autoRun = false`** を強制設定します。そのうえで、フレームワークが以下の順序で確実に1回だけコンテナを構築します。

```mermaid
flowchart LR
    A["Instantiate / シーン起動\n(Awake: autoRun = false)"] --> B["Prepare / PreparePlaced\n親スコープ・MoldMetadata・Catalog・引数を確定"]
    B --> C["BuildPrepared()\n親コンテナの下で1回だけ Build()"]
    C --> D["Configure(IContainerBuilder)\nHub・Ownership・引数・Install・Register"]
    D --> E["BeginUse()\nLifecycleRunner 7段階同期開始"]
```

### スコープ型の定義方法

利用者は `LifetimeObject` を継承した具象クラスを作成し、`Install` と `Register` の2メソッドをオーバーライドします（`Configure` や `Awake` は封印されているため直接オーバーライドしません）。

```csharp
using DIecast.Events;
using DIecast.Prefabs;
using DIecast.Scopes;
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
}
```

### `Configure` 内部での自動登録順序

`BuildPrepared()` の実行時、`LifetimeObject` は内部で以下の順序で VContainer の `IContainerBuilder` を構成します。

1. `builder.RegisterEventHub<LifecycleEventHub>()` — スコープの終了・破棄・子生成要求を受け取る管理用 Hub の登録。
2. `builder.RegisterInstance(ownership)` — 個体の `LifetimeOwnership` インスタンスの登録（部品へ注入可能）。
3. `arguments.Register(builder)` — `[MoldArgument]` で宣言された各引数型 `T` のアクセサ登録。
4. **`Install(new ContainerInstaller(builder))`** — 利用者が定義した `IInstaller` 群の実行。
5. **`Register(new ComponentRegister(builder, metadata))`** — 利用者が指定したスコープ内 `MonoBehaviour` の登録。**実行時の `GetComponentInChildren` は行わず、`MoldMetadata.Components` に事前保存された配列から対象を検索します**（該当コンポーネントが Prefab 内に存在しない場合は `InvalidOperationException` になります）。
6. `builder.RegisterBuildCallback(BuildCallback)` — 親子スコープ連結、`ILifetimeSpawner.SpawnConfigure` の呼び出し、`LifecycleRunner` の構築。

---

## 2. シーン起動と `MoldSceneBootstrap`

各シーンの事前生成（**SPELs-DIecast > Rebuild open scenes**、再生直前、またはビルド時）を行うと、シーン内に `[SPELs-DIecast] Scene Data` オブジェクト（`MoldSceneBootstrap` + シーン用 `MoldMetadata`）が自動配置されます。

`MoldSceneBootstrap`（`[DefaultExecutionOrder(-10000)]`）はシーンの `Awake` の最優先タイミングで次を実行します。

1. シーン専用カタログ（`Catalog_<SceneGUID>.asset`）を `MoldObjects` にアタッチする。
2. `RootLifetimeScope` を構築し、シーン直下に置かれた `ILifetimeSpawner` の `SpawnConfigure` を完了させる。
3. シーンに直接配置された有効（`activeInHierarchy == true`）な `Mold` を階層順（親 → 子）に起動する。
   - シーン直下の配置 `Mold` は `RootLifetimeScope` の子スコープになります。
   - 別の配置 `Mold` の配下に置かれた配置 `Mold` は、最寄りの親配置 `Mold` の子スコープになります。
4. シーン破棄時（`OnDestroy`）には、そのシーンのカタログ登録を解除し、ルート配下のスコープ群を破棄します。

::: warning 注意事項
- `RootLifetimeScope` は、シーン上の無関係な通常 `MonoBehaviour` に対して VContainer の自動フィールド/メソッド注入（`autoInjectGameObjects`）を行いません。DI に参加するのは `Mold` 内の部品と `ILifetimeSpawner` のみです。
- VContainer の `VContainerSettings` アセットにある `Root Lifetime Scope` 欄には、SPELs-DIecast の `RootLifetimeScope` を設定しないでください（空欄のままにします）。
:::

---

## 3. `IInjectable` と `InjectableResolver`

スコープ内の `MonoBehaviour` が DI コンテナからサービス・`EventPort`・生成時引数を受け取るには、`IInjectable`（またはそれを継承する `ISubscriberComponent` / `IViewUpdater` / `ISubscribingViewUpdater`）を実装します。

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
        LifecycleEventHub lifecycleHub;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out option);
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
            // スコープ内の全 IInjectable 部品の Injection が完了した直後に1回だけ呼ばれる
        }
    }
}
```

- **`resolver.Inject<T>(out T value)`**: スコープ（または親スコープ）のコンテナから型 `T` を解決して代入します。`PooledFactory` による再貸出時は毎回新しい引数・期間専用 `LifecycleEventHub` で `Injection` が再実行されます。
- **`resolver.Injected`**: 同一スコープ内の **すべての `IInjectable.Injection` が完了した直後（第2フェーズ）** に発火する `LifecycleCompletion` です。他部品の注入完了を前提とする初期化に使います。
- **`resolver.Fail(Exception exception)`**: 起動条件を満たせない場合に呼び出すと、以降の使用開始フェーズを直ちに中断し、プール対象であってもプールへ戻さず安全に破棄（`Destroy`）したうえで例外を送出します。

---

## 4. `LifetimeOwnership.Track` による表示階層と破棄責任の分離

Unity の UI（uGUI）では、ツールチップ・モーダル・ドラッグ中のオーバーレイ要素などを最前面に描画するため、元の個体の `Transform` から切り離して画面最上位の専用 `Canvas` 直下へ `SetParent` で移動したい場面が頻繁にあります。

しかし、`Transform` の親子関係を切り離すと、元の個体が非表示化・破棄されたときに別 `Canvas` へ移した UI 要素だけが画面に取り残される（リークする）問題が起きます。

SPELs-DIecast では、すでに動的生成 `Mold` 本体についても「制御用の `LifetimeObject` ホスト（親 `LifetimeObject` 配下）」と「見た目用の Prefab インスタンス（Spawner の `Transform` 配下）」を分離して管理しており、この所有権追跡機構を **`LifetimeOwnership`** として公開しています。

```mermaid
flowchart TB
    subgraph ScopeHierarchy["DI・制御階層 (親 LifetimeObject 配下)"]
        Host["WidgetLifetime (LifetimeObject)\n+ LifetimeOwnership"]
    end

    subgraph WorldOrList["Spawner 配下の表示階層"]
        Body["Widget 本体 GameObject\n(生成時に自動 Track 済)"]
    end

    subgraph OverlayCanvas["別 Canvas (最前面 OverlayCanvas)"]
        Popup["切り離して移動した Popup UI\nownership.Track(popupObject)"]
    end

    Host == "SetActive 同期 & 最終 Destroy 責任" ==> Body
    Host == "SetActive 同期 & 最終 Destroy 責任" ==> Popup
```

### `LifetimeOwnership.Track` の使い方

`LifetimeOwnership` は各スコープに自動登録されているため、`resolver.Inject(out ownership)` で受け取り、別階層へ移動または追加生成した `GameObject` を `ownership.Track(target)` に渡します。

```csharp
using DIecast.Lifetimes;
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

### `LifetimeOwnership.Track(GameObject ownedObject)` の動作契約

1. **登録直後の初期非表示化**: `Track` を呼んだ時点で `ownedObject.activeSelf` が `true` の場合、開始フェーズ完了（第7フェーズの表示有効化）まで一旦 `SetActive(false)` に揃えられます。重複して同じ `GameObject` を `Track` しても無視されます。
2. **表示・非表示の自動同期**: スコープの使用開始完了時に `SetActive(true)`、使用終了（`EndRequest` でのプール返却待機中を含む）時に `SetActive(false)` が自動で切り替わります。
3. **最終破棄時の確実な `Destroy`**:
   - `PooledFactory` でプールへ返却された時点では `SetActive(false)` になるだけで `Destroy` されず、再貸出時にそのまま再利用できます（そのため上の例のように初回のみ `SetParent` + `Track` します）。
   - スコープ本体（`LifetimeObject`）が最終的に破棄されるとき（非プール `Factory` の使用終了時、`DestroyRequest` 時、またはプールの破棄時）に、追跡中のすべての `GameObject` が自動的に `Object.Destroy` されます。
