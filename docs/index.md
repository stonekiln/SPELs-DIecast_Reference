---
title: Overview（概要・全体アーキテクチャ）
description: SPELs-DIecast (com.stonekiln.spels-diecast 0.6.1+) の目的、解決する3つの構造的課題、4機能群アーキテクチャと深さ2公開名前空間の設計原則。
---

# SPELs-DIecast リファレンス（Overview）

**SPELs-DIecast**（パッケージID: `com.stonekiln.spels-diecast`、対象バージョン: `0.6.1+`）は、**Unity 6（`6000.3+`）** 向けに **VContainer（`1.18.0`）** の依存性注入（DI）と **R3（`1.3.1`）** のリアクティブイベント基盤を統合したオープンソースフレームワーク（MIT License）です。

名称の **SPEL** は4つの機能群 **S**copes・**P**refabs・**E**vents・**L**ifetimes の頭文字に由来し（「スペルズ」と読みます）、**DIecast** は依存性注入（**DI**）と金型（die）から個体を鋳造するダイカスト（**die-cast**）を重ねています。

---

## 解決する3つの構造的課題

中〜大規模な Unity アプリケーションでは、動的に生成・破棄・再利用されるオブジェクトが増えるにつれて、標準の `MonoBehaviour` や単一コンテナ前提の DI だけでは次の3つの課題が顕在化します。

| 課題領域 | 従来の Unity + 個別ライブラリ構成で起きる問題 | SPELs-DIecast の解決アプローチ |
|---|---|---|
| **1. 個体スコープと階層走査コスト** | 動的生成のたびに `GetComponentsInChildren` やリフレクションによる注入対象探索が走り、多部品オブジェクトの大量生成時にフレームスパイクや GC 割り当てが発生する。また UI 要素を別 `Canvas` へ移動すると `Transform` 親子関係と破棄責任が乖離する。 | Editor 時に `MoldBaker` が部品構成と到達可能カタログを事前生成し、**Player 実行時の階層再走査とリフレクションを排除**。別 `Canvas` への UI 移動は `LifetimeOwnership.Track` で追跡する。 |
| **2. Prefab 引数受け渡しの非型安全性** | `Instantiate` 後の初期化メソッド呼び出し忘れ、引数の型不一致、スコープ未設定、非シリアライズ型の誤配置が実行時まで発覚しない。 | パラメータ注入前の抽象化プレハブ **`Mold`** と `[MoldArgument]`・`Factory<TDelegate>` / `PooledFactory<TDelegate>` により、**0〜3個の型付き引数をコンパイル時＋再生/ビルド前静的検査で保証**する。 |
| **3. 初期化順序競合とプール再利用時の状態汚染** | `Awake` / `OnEnable` / `Start` の発火順依存により初期イベントを取りこぼす。またプール返却時に購読解除漏れや遅延コールバックが残り、再貸出後の別個体へ状態が混入する。 | `LifecycleRunner` が **7段階の同期フェーズ** で全対象部品を揃えて進行させ、`LifetimePool` は固定 DI コンテナを保ったまま **貸出期間寿命 `UsageLifetime` と期間専用 `LifecycleEventHub` のみを差し替える**。 |

---

## 全体アーキテクチャ

SPELs-DIecast は、検査とメタデータ生成を担う **Editor 事前生成パイプライン**（`DIecast.Editor`）と、事前生成されたメタデータを使ってゼロ走査で動作する **実行時4機能群**（`DIecast.Runtime`）に明確に分離されています。

```mermaid
flowchart TB
    subgraph Editor["Editor 事前生成・静的検証 (DIecast.Editor)"]
        Baker["MoldBaker / PlacedMoldChecker"]
        Meta["MoldMetadata (Prefab & Scene Data)"]
        Catalog["PrefabCatalog (Assets/SPELs-DIecast/Generated)"]
        Linker["EventHubLinkerProcessor (IL2CPP link.xml)"]
        Baker --> Meta
        Baker --> Catalog
        Baker --> Linker
    end

    subgraph Runtime["Player / Play Mode 実行時 (DIecast.Runtime)"]
        Boot["MoldSceneBootstrap → RootLifetimeScope"]
        Scopes["DIecast.Scopes\n個体DIスコープ・所有権追跡"]
        Prefabs["DIecast.Prefabs\nFactory / PooledFactory / シーン配置Mold"]
        Events["DIecast.Events\nEventObject / EventPort / EventExchanger / EventHub"]
        Lifetimes["DIecast.Lifetimes\n7段階同期フェーズ / UsageLifetime / LifetimePool"]
        Input["InputSystem 任意連携 (DIECAST_INPUT_SYSTEM)\nMap貸出・優先順位・UIゲート"]

        Boot --> Scopes
        Prefabs --> Scopes
        Scopes --> Events
        Scopes --> Lifetimes
        Input -.-> Events
        Input -.-> Lifetimes
    end

    Meta ==> Boot
    Catalog ==> Prefabs
```

---

## 4つの機能群（SPEL）と深さ2公開名前空間の原則

利用者のコードで `using` 宣言が増殖するのを防ぎ、公開契約と内部実装の境界を明確にするため、SPELs-DIecast は厳格な **名前空間の深さ規則** を採用しています。

- **深さ2（`DIecast.<機能群>`）**: 利用者がコード上で直接型名を記述するすべての公開型（基底クラス、実装インターフェース、属性、フィールド型、コールバック引数型、拡張メソッド定義クラス）。
- **深さ3〜4（`DIecast.<機能群>.<下位機能>...`）**: 利用者が型名を直接書かない内部ランナー、シリアライズ保持データ、ブートストラップ機構。

| 機能群 | 公開名前空間（深さ2） | 主な公開型 | 役割の要約 |
|---|---|---|---|
| **Scopes** | `DIecast.Scopes` | `LifetimeObject`, `ContainerInstaller`, `ComponentRegister`, `IInjectable`, `InjectableResolver`, `LifetimeOwnership` | 個体ごとの明示的 DI スコープ構築（`autoRun` 無効化 → `Prepare` → 単発 `Build`）と、別階層へ移動した `GameObject` の所有権追跡。 |
| **Prefabs** | `DIecast.Prefabs` | `MoldAttribute`, `MoldArgumentAttribute`, `ILifetimeSpawner`, `SpawnerBuilder`, `Factory<TDelegate>`, `PooledFactory<TDelegate>`, `MoldObjects` | `Mold`（パラメータ注入前の抽象化プレハブ）の宣言、0〜3引数の型安全な動的生成・プール生成、シーン直接配置 Mold の起動。 |
| **Events** | `DIecast.Events` | `EventObject`, `RequestEvent`, `ResponseEvent`, `EventPort<T>`, `EventExchanger<TReq, TRes>`, `EventHubAttribute`, `BuilderExtensions`, `EventBusExtensions` | 不変 `record` による個体スコープ内単方向通知・要求応答、および複数通信路を束ねる `[EventHub]` の寿命・循環依存検査。 |
| **Lifetimes** | `DIecast.Lifetimes` | `UsageLifetime`, `LifecycleEventHub`, `EndRequest`, `DestroyRequest`, `SpawnRequest`, `ViewBinding`, `IViewBindable`, `ISubscriberComponent`, `IReleasable` 等 | 7段階同期ライフサイクル進行、Editor 表示プレビュー用 `ViewBinding`、DI コンテナ固定再利用プールと親子スコープ終了契約。 |

::: tip 任意機能と Editor アセンブリ
- **`DIecast.Editor`**（Editor 専用アセンブリ）: `MoldBaker`、`MoldSettings`、`MoldBuildGuard`、`MoldCatalogWindow` などの事前生成・検査・プレビュー機能を提供します。
- **Input System 連携（`DIECAST_INPUT_SYSTEM`）**: プロジェクトに `com.unity.inputsystem` が導入されている場合のみ条件付きでコンパイルされ、Action Map の参照カウント貸出・排他制御・優先順位・UI クリック貫通防止ゲート・イベントコード自動生成を提供します（実行時の公開型はすべて深さ2の `DIecast.Events` 名前空間、Editor 拡張は `DIecast.Editor.InputSystem` に配置されます）。
:::

---

## アセンブリ構成と依存関係

| アセンブリ名 | 対象プラットフォーム | `autoReferenced` | 有効化条件・主な依存 |
|---|---|---|---|
| `DIecast.Runtime` | Runtime / Editor | `true` | 本体コア。`VContainer`（`1.18.0`）、`R3.dll`（`1.3.1`） |
| `DIecast.Editor` | Editor のみ | `true` | `DIecast.Runtime`、`VContainer` |
| `DIecast.Runtime.InputSystem` | Runtime / Editor | `true` | `com.unity.inputsystem >= 1.0.0`（`DIECAST_INPUT_SYSTEM`） |
| `DIecast.Runtime.InputSystem.UI` | Runtime / Editor | `true` | `com.unity.inputsystem >= 1.0.0` かつ `com.unity.ugui >= 1.0.0`（`DIECAST_UGUI`） |
| `DIecast.Editor.InputSystem` | Editor のみ | `true` | `com.unity.inputsystem >= 1.0.0`（`DIECAST_INPUT_SYSTEM`） |

`autoReferenced: true` のため、`Assembly-CSharp` からは追加設定なしで利用できます。独自の `.asmdef` を切る場合は、参照（` Assembly Definition References`）に `DIecast.Runtime`（Input System 連携を使う場合は `DIecast.Runtime.InputSystem` / `DIecast.Runtime.InputSystem.UI`）を追加してください。

---

## リファレンス全10ページ案内

| ID | ページ | 内容 |
|---|---|---|
| `G-01` | **[Overview](/)**（本ページ） | 解決する3課題、全体アーキテクチャ、4機能群と深さ2名前空間原則 |
| `G-02` | **[Getting Started](/getting-started)** | Unity 6（`6000.3`）UPM 導入手順、`scopedRegistries`、`com.cysharp.r3` 案内、`ProjectSettings`、最小サンプル |
| `G-03` | **[Core Concepts](/concepts)** | 個体スコープ、`Mold` の概念と命名理由、`LifetimeObject` と `UsageLifetime` の違い、Editor 事前生成 |
| `G-04` | **[Scopes & Ownership](/scopes)** | `LifetimeObject`（明示 `Prepare`/`Build`）、`MoldSceneBootstrap`、`LifetimeOwnership.Track` |
| `G-05` | **[Prefabs, Molds & Preview](/prefabs-and-molds)** | `MoldMetadata`、`[MoldArgument]`、`ILifetimeSpawner`、`Factory` / `PooledFactory`、シーン配置、`ViewBinding` |
| `G-06` | **[Events & EventHub](/events)** | `EventObject` record、`EventPort<T>`、`EventExchanger`、`[EventHub]` の寿命・循環依存検査 |
| `G-07` | **[Lifetimes & Pooling](/lifetimes-and-pooling)** | 7段階同期フェーズ、`LifetimePool`、`UsageLifetime`、`EndRequest` vs `DestroyRequest`、親子返却契約 |
| `G-08` | **[Input System Integration](/input-system)** | Map 貸出・排他・優先順位・押下フィルタ・UI ゲート・`.inputactions` からのコード生成 |
| `G-09` | **[Diagnostics & Guards](/diagnostics)** | `MoldBaker`、入れ子 Mold 禁止（`0.6.0`）、`PlacedMoldChecker`（`0.6.1`）、再生/ビルド前ガード、エラー対処表 |
| `G-10` | **[Public API & Migration](/api-and-changelog)** | 深さ2公開型リファレンス一覧、`0.1.0`〜`0.6.1+` 変更履歴と破壊的変更の移行表 |

::: info AI・LLM 向け単一テキスト版
日本語全10ページ（`G-01`〜`G-10`）を単一のプレーンテキストに統合した **[`llms-full.txt`](/llms-full.txt)**（および索引 **[`llms.txt`](/llms.txt)**）をビルド時に自動生成しています。コーディング支援 AI へのコンテキスト投入にそのまま利用できます。
:::
