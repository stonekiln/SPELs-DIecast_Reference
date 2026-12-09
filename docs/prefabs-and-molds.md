---
title: Prefabs, Molds & Preview（Mold・Factory・表示プレビュー）
description: DIecast.Prefabs の MoldMetadata、[MoldArgument]、ILifetimeSpawner、Factory / PooledFactory、シーン直接配置 Mold、ViewBinding Editor プレビューの詳細仕様。
---

# Prefabs, Molds & Preview（Mold・Factory・表示プレビュー）

`DIecast.Prefabs` は、パラメータ注入前の抽象化プレハブ（**`Mold`**）に対してスコープ型と引数契約を事前定義し、`Factory<TDelegate>` / `PooledFactory<TDelegate>` による型安全な動的生成、シーン直接配置、および `ViewBinding` による Editor 表示プレビューを提供する機能群です。

---

## 公開型一覧（`DIecast.Prefabs`）

| 型名 | 種別 | 役割 |
|---|---|---|
| `MoldAttribute` | `sealed class : Attribute` | `ILifetimeSpawner` 実装クラスの Factory フィールドに付与し、`PrefabRoot` からの拡張子なし論理パス（`[Mold("Folder/Name")]`）を関連付ける。 |
| `MoldArgumentAttribute` | `sealed class : Attribute` | `LifetimeObject` 派生クラスに付与し、生成時またはシーン配置時に受け取る引数の型（`[MoldArgument(typeof(T))]`、0〜3個）を宣言する。 |
| `ILifetimeSpawner` | `interface` | `Mold` から子スコープ個体を生成する `MonoBehaviour` が実装するインターフェース。`SpawnConfigure(SpawnerBuilder)` で Factory をバインドする。 |
| `SpawnerBuilder` | `sealed class` | `SpawnConfigure` に渡されるビルダ。`Register()`（または移行用の `Register(GameObject)`）で `SpawnerInjector` を返す。 |
| `Factory<TDelegate>` | `sealed class` | 非プールの生成ファクトリ。`Spawn` プロパティ（`TDelegate` 型）を呼び出すたびに新規個体を生成し、使用終了（`EndRequest`）時に破棄する。 |
| `PooledFactory<TDelegate>` | `sealed class` | プール再利用付きの生成ファクトリ。`Spawn` で待機個体を再利用（無ければ新規作成）し、使用終了（`EndRequest`）時に自動でプールへ返却する。 |
| `IMoldFactory` | `interface` | `Factory<TDelegate>` と `PooledFactory<TDelegate>` の共通マーカーインターフェース。 |
| `MoldObjects` | `static class` | 現在読み込まれているシーンの `PrefabCatalog` から、論理パスに対応する元 Prefab の `GameObject` 資産参照を同期取得（`Load(string path)`）する。 |

*(下位名前空間 `DIecast.Prefabs.Spawning` の `SpawnerInjector`、`DIecast.Prefabs.Molds` の `MoldMetadata` / `MoldSceneBootstrap`、`DIecast.Prefabs.Catalogs` の `PrefabCatalog` / `MoldPath` はフレームワークが管理し、利用者が直接型名を書く必要はありません。)*

---

## 1. `MoldMetadata` と `[MoldArgument]` の契約

`Mold` 配置フォルダ（既定: `Assets/DIecastMolds`）配下に置かれたすべての Prefab には、Editor の事前生成によってルートの `GameObject` に **`MoldMetadata`** コンポーネントが自動付与されます。

### スコープ型の設定

1. `LifetimeObject` を継承したスコープ型クラスを定義します（**Prefab 内に `LifetimeObject` コンポーネントを直接アタッチしてはいけません**）。
2. Prefab ルートの `MoldMetadata` Inspector にある **スコープ型** プルダウンから、対象の `LifetimeObject` 派生クラスを選択します。
3. スコープ型は生成側（Spawner）ではなく **`Mold` 側（`MoldMetadata`）が単一の正本として保持** します。

### `[MoldArgument(typeof(T))]` による引数宣言

生成時に外部から注入するパラメータがある場合、スコープ型クラスに `[MoldArgument(typeof(T))]` を0〜3個宣言します。

```csharp
using DIecast.Prefabs;
using DIecast.Scopes;

namespace MyApp.Notices
{
    public sealed record NoticePayload(string Header, string Body);
    public sealed record NoticeTheme(int AccentCode);

    [MoldArgument(typeof(NoticePayload))]
    [MoldArgument(typeof(NoticeTheme))]
    public sealed class NoticeBannerLifetime : LifetimeObject
    {
        protected override void Install(ContainerInstaller installer)
        {
        }

        protected override void Register(ComponentRegister register)
        {
            register.ComponentInChild<NoticeBannerView>();
        }
    }
}
```

#### `[MoldArgument]` の検証ルール

- **引数個数**: **0〜3個**（4個以上の値を渡したい場合は、意味のある `record` や `readonly struct` にまとめて渡します）。
- **型の重複禁止**: DI コンテナ内で型ごとに解決するため、**同じ型を複数回宣言すること（例: `int` を2つ）はできません**。意味ごとの専用型で包んでください。
- **予約型の禁止**: `LifetimeArguments` と `LifecycleEventHub` はフレームワーク管理用のため引数に指定できません。
- **Factory との集合照合**: `MoldBaker` が、`[MoldArgument]` で宣言された型の集合と、`[Mold]` 付き Factory デリゲートの引数型の集合（`Func` の戻り値型を除く）が過不足なく一致するかを静的に検査します（宣言順とデリゲート引数順が異なっていても型集合が一致していれば解決されます）。
- **シリアライズ可否と配置制限**: `Factory` / `PooledFactory` 専用で生成する `Mold` には、インターフェースや C# `record` など **Unity がシリアライズできない実行時型も自由に宣言できます**。一方、シーンに直接配置する `Mold` の引数はすべて Unity Inspector でシリアライズ可能な型である必要があります（違反時は配置時点で `PlacedMoldChecker` がエラーを通知します）。

---

## 2. `ILifetimeSpawner` と `Factory` / `PooledFactory`

動的に `Mold` を生成する `MonoBehaviour` は **`ILifetimeSpawner`** を実装します（シーン直下のオブジェクトでも、他の `Mold` の内部部品でも実装可能です）。

### プールの有無はフィールドの型で決まる（`0.5.0+` 契約）

```csharp
using System;
using DIecast.Prefabs;
using UnityEngine;

namespace MyApp.Notices
{
    public sealed class NoticeDirector : MonoBehaviour, ILifetimeSpawner
    {
        // 非プール: Spawn のたびに生成し、EndRequest で Destroy される
        [Mold("Notices/ModalDialog")]
        Factory<Func<NoticePayload, NoticeDialogHandle>> dialogFactory;

        // プール再利用: EndRequest でプールへ返却され、次回の Spawn で再利用される
        [Mold("Notices/Banner")]
        PooledFactory<Action<NoticePayload, NoticeTheme>> bannerPool;

        public void SpawnConfigure(SpawnerBuilder builder)
        {
            builder.Register().Inject(out dialogFactory);
            builder.Register().Inject(out bannerPool, maxRetained: 32);
        }

        public void ShowNotice(NoticePayload payload, NoticeTheme theme)
        {
            bannerPool.Spawn(payload, theme);
        }

        public NoticeDialogHandle OpenModal(NoticePayload payload)
        {
            return dialogFactory.Spawn(payload);
        }
    }
}
```

### `TDelegate` に指定できるデリゲート型

`Factory<TDelegate>` および `PooledFactory<TDelegate>` の型引数 `TDelegate` には、標準の **`Action` 系（戻り値なし）** または **`Func` 系（生成した子スコープから解決した値を1つ返す）** の0〜3引数を指定します（独自定義の `delegate` 型はエラーになります）。

| 引数個数 | 戻り値なし（`Action` 系） | 戻り値あり（`Func` 系） |
|---|---|---|
| **0引数** | `Action` | `Func<TResult>` |
| **1引数** | `Action<T1>` | `Func<T1, TResult>` |
| **2引数** | `Action<T1, T2>` | `Func<T1, T2, TResult>` |
| **3引数** | `Action<T1, T2, T3>` | `Func<T1, T2, T3, TResult>` |

- **`Func<..., TResult>` の戻り値解決**: 子スコープの使用開始フェーズ（7段階）が完了した直後に、子スコープの DI コンテナから `Resolve<TResult>()` で解決されたインスタンスが返ります（`Register` で登録した `MonoBehaviour` や、`Install` で登録したサービス、`LifecycleEventHub` などを取得できます）。万一 `TResult` がコンテナに未登録で解決に失敗した場合は、生成した個体に自動で `DestroyRequest` が送られてリークを防いだうえで例外が送出されます。
- **`maxRetained`（最大保持数）**: `PooledFactory<TDelegate>` の `Inject` では `maxRetained`（既定値: `SpawnerInjector.DefaultMaxRetained = 64`、`1` 以上必須）を指定できます。プール待機数が上限を超えている状態で返却された余剰個体は自動的に `Destroy` されます。
- **生成される個体側の透過性**: 生成された個体の中の部品は、自分が `Factory`・`PooledFactory`・シーン直接配置のどれで作られたかを知る必要がありません。使用を終えるときは常に `LifecycleEventHub.End` へ `new EndRequest()` を送るだけで、`PooledFactory` 由来ならプール返却、それ以外なら破棄が自動選択されます。

### 同じ Spawner 内に同一型の Factory フィールドが複数ある場合

1つの `ILifetimeSpawner` クラスに **まったく同じ閉じた型（例: `PooledFactory<Action<NoticePayload>>` が2つ）** のフィールドを複数持つ場合は、`Inject` の `fieldName` 引数に `nameof(フィールド名)` を渡して対応先を明示します。

```csharp
[Mold("Notices/InfoToast")]
PooledFactory<Action<NoticePayload>> infoToast;

[Mold("Notices/WarningToast")]
PooledFactory<Action<NoticePayload>> warningToast;

public void SpawnConfigure(SpawnerBuilder builder)
{
    builder.Register().Inject(out infoToast, nameof(infoToast), maxRetained: 16);
    builder.Register().Inject(out warningToast, nameof(warningToast), maxRetained: 8);
}
```

---

## 3. シーン直接配置 `Mold`（Placed Molds）

画面レイアウトの固定領域やステージ基盤のように、シーン読み込み時から定位置に1つ存在する `Mold` は、Spawner を書かずに **Prefab をそのままシーン階層へドラッグ＆ドロップして配置** できます。

```mermaid
flowchart LR
    Scene["シーン読み込み\nMoldSceneBootstrap.Awake"] --> Root["RootLifetimeScope 構築"]
    Root --> P1["シーン直下の配置 Mold\n(親 = RootLifetimeScope)"]
    P1 --> P2["配置 Mold 配下に置いた別 Mold\n(親 = 最寄りの親配置 Mold)"]
```

### シーン直接配置 `Mold` の規則

1. **起動条件とスコープ階層**: シーン起動時に `activeInHierarchy == true` の配置 `Mold` がそのままの `Transform` 位置で起動します（非アクティブな配置 `Mold` は起動しません）。シーン直下なら `RootLifetimeScope` の子スコープ、別の配置 `Mold` の階層下なら最寄りの親配置 `Mold` の子スコープになります。
2. **Inspector での引数入力**: シーン上に置いた `Mold` インスタンスの `MoldMetadata` にのみ **引数（置いた Mold の入力）** スロットが表示されます（Prefab アセット側では型一覧のみ表示され値入力はできません）。**すべての引数スロットを入力済みにしないと再生・ビルド前ガードで停止します**（数値の `0` や `false` を意図して渡す場合は左側のチェックボックスをオンにします）。
3. **非シリアライズ引数型の配置禁止（`0.6.1` 即時検査）**: Unity がシリアライズできない引数型を持つ `Mold` は Factory 専用です。誤ってシーンに置くと、`PlacedMoldChecker` が配置時点で即座に Console エラーを出力します。
4. **非プール・部品追加制限**: 配置 `Mold` はプールされず、`EndRequest` で破棄されます。また、シーン上のオーバーライドとして配置 `Mold` に後から `MonoBehaviour` を追加することはできません（元の `Mold` Prefab アセット側に追加してください）。
5. **Prefab 内での `Mold` 入れ子との違い**: **Prefab アセットの内部** に別の `Mold` を入れ子配置することは禁止（`0.6.0`）ですが、**シーン階層上で** ある配置 `Mold` の子として別の独立した `Mold` を並べることは正式にサポートされています。

---

## 4. `IViewBindable` / `ViewBinding` と Editor 表示プレビュー

DI を使う設計では、実行時に値が注入されるまで UI テキストやアイコンが空欄・ダミー表示になりやすく、Prefab 編集時やシーンレイアウト時に完成後の見た目を確認しにくい課題があります。

`DIecast.Lifetimes` の **`IViewBindable`** と **`ViewBinding.Of(...)`** を使うと、実行時の表示更新ロジック（第3・第4フェーズ）と **再生なしの Editor 表示プレビュー** を同じ1つの定義で両立できます。

### `IViewBindable` の実装

1〜3個のデータ取得デリゲート（`source` / `source1..3`）と、受け取った値を UI コンポーネントへ反映する `update` デリゲート（および任意で全部品更新後に呼ばれる `updated` コールバック）を `ViewBinding.Of` で記述します。

```csharp
using DIecast.Lifetimes;
using DIecast.Scopes;
using UnityEngine;
using UnityEngine.UI;

namespace MyApp.Notices
{
    [System.Serializable]
    public struct BannerContent
    {
        public string Title;
        public Color AccentColor;
    }

    public sealed class NoticeBannerView : MonoBehaviour, IInjectable, IViewBindable
    {
        [SerializeField] Text titleLabel;
        [SerializeField] Image accentBar;

        BannerContent content;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out content);
        }

        public ViewBinding View => ViewBinding.Of(
            source: () => content,
            update: value =>
            {
                if (titleLabel != null)
                {
                    titleLabel.text = value.Title;
                }
                if (accentBar != null)
                {
                    accentBar.color = value.AccentColor;
                }
            },
            updated: () =>
            {
                // 同一スコープ内の全 View 更新が完了した直後（第4フェーズ）に呼ばれる（省略可）
            });
    }
}
```

::: warning `IViewBindable` 実装時の重要ルール
1. **`View` プロパティ取得時はデリゲートを組み立てるだけにする**: Editor ベイク時にも入力型抽出のため `View` プロパティが参照されます。DI されたフィールド（上の `content` など）には `View` ゲッター直下では触れず、必ず `source: () => ...` ラムダの中で読み取ってください。
2. **`IViewUpdatable` との排他**: 1つの `MonoBehaviour` に `IViewBindable` と `IViewUpdatable` を同時に実装することはできません（事前生成でエラーになります）。また、`ViewBinding.Of` の入力型は Unity Inspector でシリアライズ可能な型（プリミティブ、`string`、`[Serializable]` 構造体/クラス、`UnityEngine.Object` 派生型など）にする必要があります。
:::

### Prefab モード・シーンでのプレビュー操作

- **Prefab モードでの単体プレビュー**:
  1. 対象 `Mold` の Prefab を開き、ルートの `MoldMetadata` Inspector にある **表示入力** セクションを開きます（スコープ内の全 `IViewBindable` 部品の入力欄が一箇所に集約表示されます）。
  2. 確認したいテスト値を入力し、**プレビュー表示** トグルをオンにします。
  3. 元の Prefab を汚染しない一時複製（`HideAndDontSave`）が Scene ビュー上に描画され、値や階層を編集すると即座に再描画されます。Prefab 保存（Auto Save 含む）時は一時的に外れて保存直後に自動復帰し、再生やコンパイルの前に自動破棄されます。
- **開いているシーンの配置 `Mold` 一括プレビュー**:
  - メニューの **SPELs-DIecast > Preview > Show placed Molds in open scenes** で、開いているシーン内のすべての配置 `Mold` にプレビューを一括重畳できます（引数だけで依存が解決できる部品は配置 `Mold` に入力した実引数からそのまま描画されます）。
  - 解除は **SPELs-DIecast > Preview > Hide all previews** を実行します。

---

## 5. 到達性カタログと `MoldObjects.Load`

- **到達性カタログ（`PrefabCatalog`）**: 各シーンの事前生成時に、シーン上の Spawner と配置 `Mold` から `[Mold("...")]` 参照を辿って到達可能な `Mold` だけが `Assets/SPELs-DIecast/Generated/Catalog_<SceneGUID>.asset` に記録されます。メニューの **SPELs-DIecast > Mold catalog** ウィンドウで、全 `Mold` と各シーンカタログの依存経路（`<Source> → <Member>`）を一覧確認できます。
- **加算シーン読み込み（Additive Scene Loading）**: 複数シーンを同時に読み込むと各シーンのカタログが統合されます。同一の論理パスが同じ Prefab を指していれば共存でき、アンロード時にはそのシーンの登録分だけが安全に解除されます。
- **`MoldObjects.Load(string path)`**: 現在読み込まれているシーンのカタログから、論理パスに対応する元 Prefab の `GameObject` アセット参照を辞書検索で返します（`Instantiate` は行いません。また文字列呼び出しだけではビルド収集の起点にならないため、`[Mold]` で到達可能なパスに対して使用します）。
