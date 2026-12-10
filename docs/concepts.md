---
title: Core Concepts（中核概念と設計思想）
description: 個体単位のDIスコープ、Mold（パラメータ注入前の抽象化プレハブ）の命名理由、LifetimeObjectとUsageLifetimeの責務境界、Editor事前生成。
---

# Core Concepts（中核概念と設計思想）

SPELs-DIecast の API を迷わず使いこなすうえで特に重要な **4つの設計概念** を解説します。

---

## 1. 個体単位の DI スコープと親子階層

一般的な DI コンテナの利用では「シーンにつき1つのコンテナ」を置く構成が多く採られますが、Unity では同じ Prefab から生成された複数の個体（複数のウィンドウ、複数のリスト項目、複数のアクターなど）が同時に存在します。シーン単一コンテナでは「同じ個体の内部部品同士だけでイベントや状態を共有したい」という要求に対して個体の識別子引き回しが必要になり、別個体へのイベント混線が起きやすくなります。

SPELs-DIecast では、**1つの `Mold` インスタンスが1つの独立した DI スコープ（`LifetimeObject`）** を持ちます。

```mermaid
flowchart TB
    Root["RootLifetimeScope\n(シーン起動時に MoldSceneBootstrap が自動構築)"]
    PlacedParent["シーン配置 Mold (親スコープ)\nLifetimeObject"]
    PlacedChild["シーン配置 Mold (子スコープ)\n最寄りの親 Mold の子コンテナ"]
    Spawned1["Factory / PooledFactory 生成個体 #1\n独立した子 LifetimeObject + 専用 EventPort"]
    Spawned2["Factory / PooledFactory 生成個体 #2\n独立した子 LifetimeObject + 専用 EventPort"]

    Root --> PlacedParent
    PlacedParent --> PlacedChild
    PlacedParent --> Spawned1
    PlacedParent --> Spawned2
```

- **スコープ分離**: 個体 `#1` のスコープに登録された `EventPort<T>` やサービスは個体 `#1` 内の部品だけに注入され、個体 `#2` と混線しません。
- **親スコープからの継承**: 子スコープは親スコープ（および `RootLifetimeScope`）に登録された共通サービスや上位イベント通信路をそのまま注入して利用できます。

---

## 2. `Mold` の概念と、型名に `Mold` を残す理由

### `Mold` ＝ パラメータ注入前の抽象化プレハブ

SPELs-DIecast における **`Mold`（モールド：鋳型・金型）** とは、**「パラメータ注入前の抽象化プレハブ」** を指す中核概念です。

通常の Unity Prefab は単なる `GameObject` とコンポーネント値のシリアライズ資産ですが、`Mold` 配置フォルダ（既定: `Assets/DIecastMolds`）に置かれた Prefab は Editor の事前生成によってルートに `MoldMetadata` を持ち、次の契約を備えた「型付きの鋳型」として扱われます。

1. **スコープ型の宣言**: どの `LifetimeObject` 派生クラスで DI スコープを構築するか。
2. **生成引数の型契約**: `[MoldArgument(typeof(T))]` により、生成時（またはシーン配置時の Inspector スロット）にどの型の引数を何個（0〜3個）受け取るか。
3. **事前走査済みの部品・Factory・表示入力一覧**: スコープ内に含まれる対象 `MonoBehaviour`、下位の `[Mold]` Factory 参照、`IViewBindable` のプレビュー入力スロット。

### なぜ名前空間は `DIecast.Prefabs` なのに型名・属性名に `Mold` を残すのか

4つの機能群の名前空間としては、Unity 開発者が「Prefab の生成や設定に関する機能群である」と一目で探せるよう、一般名詞の **`DIecast.Prefabs`** を採用しています。

しかし、コードや Inspector 上で **「通常の Unity Prefab」と「スコープ型・引数契約・事前生成メタデータを持つ抽象化プレハブ」を同じ `Prefab` という語で呼ぶと、両者の境界が曖昧になり誤用を招きます**。具体的には次のような制約の違いがあります。

| 観点 | 通常の Unity Prefab（`PrefabRoot` 外） | `Mold`（`PrefabRoot` 配下の抽象化プレハブ） |
|---|---|---|
| **役割** | 見た目や部品を束ねる再利用サブ階層（単なる部品塊） | **独立した単一の DI スコープ境界** と引数契約を持つ生成単位 |
| **他の `Mold` 内部への Prefab 入れ子** | **可能**（`Mold` の内部に見た目用サブ Prefab として自由に入れ子配置できる） | **禁止（`0.6.0`〜）**（`Mold` の中に別の `Mold` を Prefab 入れ子にすると `BuildFailedException` で停止） |
| **生成・配置手段** | 通常の Prefab ワークフロー | `Factory<TDelegate>` / `PooledFactory<TDelegate>` の `[Mold("論理パス")]` 指定、またはシーン直接配置 |
| **メタデータ** | なし | ルートに `MoldMetadata` が自動付与され、スコープ型・引数・表示入力を保持 |

この **「単なる Prefab ではなく、DI スコープと引数契約を備えた鋳型である」** という特別な意味を型システムと属性上で明示し、通常 Prefab との混同を防ぐため、名前空間を `DIecast.Prefabs` としたうえであえて **`MoldAttribute`（`[Mold]`）・`MoldArgumentAttribute`（`[MoldArgument]`）・`MoldMetadata`・`MoldObjects`・`MoldBaker`** などの型名・属性名に `Mold` を残しています。

---

## 3. 2種類の `Lifetime` の明確な区別：`LifetimeObject` vs `UsageLifetime`

SPELs-DIecast では、既存の型名との互換性と各層の責務表現のため、「Lifetime」という語を含む2つの重要な公開型が存在します。**両者は所属する機能群も生存期間も異なるため、単に「Lifetime」と略して混同せず、明確に区別してください。**

| 比較軸 | `DIecast.Scopes.LifetimeObject` | `DIecast.Lifetimes.UsageLifetime` |
|---|---|---|
| **所属機能群** | **Scopes**（DI コンテナスコープ層） | **Lifetimes**（ライフサイクル・貸出期間層） |
| **正体** | VContainer の `LifetimeScope` を継承する **個体単位の物理 DI コンテナスコープ** | `Spawn` から `EndRequest` までの **1回の貸出（使用）期間ごとの購読寿命トークン** |
| **生成・破棄タイミング** | 物理的な `GameObject` インスタンスが初回生成されたときに `Build` され、`GameObject` が `Destroy` されるまで存続する | 貸出（使用開始）のたびに新しく生成され、**返却または終了（`EndRequest`）のたびに即座に破棄（Dispose）される** |
| **`PooledFactory` 再利用時の挙動** | **破棄されずプール内に保持され続ける**（同じ `GameObject` と固定 DI コンテナを再利用し、再 `Build` コストをゼロにする） | **返却時に破棄されて全購読を一括解除し、次回再貸出時に別インスタンスへ差し替わる** |
| **主な用途** | `Install(ContainerInstaller)` と `Register(ComponentRegister)` によるスコープ構成定義 | `Subscribe(SubscriptionContext context)` 内で `.AddTo(context.Lifetime)` として R3 購読やリソースの解除寿命を束ねる |

### 寿命境界の図解（プール再利用時の比較）

`Factory<TDelegate>`（非プール）では1回の使用終了とともに `GameObject` と `LifetimeObject` も破棄されますが、`PooledFactory<TDelegate>`（プール有）では **1つの `LifetimeObject` の上で複数の `UsageLifetime` が直列に入れ替わります**。

```mermaid
sequenceDiagram
    participant Spawner as Spawner (PooledFactory)
    participant LO as LifetimeObject (DIecast.Scopes)<br/>物理GameObject + 固定DIコンテナ
    participant UL as UsageLifetime (DIecast.Lifetimes)<br/>1貸出期間の購読寿命 + 期間専用Hub
    participant Comp as スコープ内部品 (MonoBehaviour)

    Note over Spawner,Comp: 初回貸出 (1回目の Spawn)
    Spawner->>LO: 初回のみ Instantiate + Prepare + Build()
    LO->>UL: UsageLifetime #1 を新規作成
    LO->>Comp: Injection(引数#1) → UpdateView → Subscribe(context.Lifetime = #1) → 表示ON
    Note over Comp: 使用中 #1<br/>(購読は UsageLifetime #1 に紐づく)
    Comp->>LO: hub.End.OnNext(new EndRequest())
    LO->>UL: UsageLifetime #1 を破棄 (購読一括解除・期間Hub#1 完了化)
    LO->>Comp: Release() → 表示OFF → 引数初期化 (プール待機)

    Note over Spawner,Comp: 再貸出 (2回目の Spawn — コンテナ再構築なし)
    Spawner->>LO: プールから既存 LifetimeObject を取得
    LO->>UL: UsageLifetime #2 を新規作成 (別インスタンス)
    LO->>Comp: Injection(引数#2) → UpdateView → Subscribe(context.Lifetime = #2) → 表示ON
    Note over LO,UL: LifetimeObject は同一のまま、<br/>UsageLifetime だけが #1 → #2 へ切り替わる
```

::: danger 再利用バグを防ぐ鉄則
1. **可変の生成引数は必ず `Injection(InjectableResolver)` で毎回受け取る**: 固定 DI コンテナ内の `Singleton` コンストラクタで初回引数をキャッシュすると、2回目の貸出時に古い引数が残ります。
2. **R3 の購読は必ず `.AddTo(context.Lifetime)` に登録する**: `GameObject` 破棄寿命（`destroyCancellationToken` 等）に紐づけると、プール返却時に `GameObject` は `Destroy` されないため購読が解除されず、再貸出時に二重購読になります。
:::

---

## 4. Editor 事前生成（Pre-Baking）と実行時ゼロ走査

Unity で DI や Prefab 管理を導入する際、実行時の `Awake` で毎回階層を走査して注入対象や Factory 属性をリフレクション探索すると、部品数や同時生成数に比例して初期化負荷が増大します。

SPELs-DIecast は **「Editor で確定できる構造情報と整合検査はすべて Editor 時に済ませる」** という原則を徹底しています。

1. **部品・Factory・引数の事前記録（`MoldMetadata`）**:
   - `MoldBaker` が Editor 上で各 `Mold` 内のライフサイクル対象部品、`ILifetimeSpawner` の `[Mold]` フィールド、`[MoldArgument]` スロット、`IViewBindable` 表示入力を走査し、`MoldMetadata` にシリアライズ保存します。
2. **シーン単位の到達性カタログ（`PrefabCatalog`）**:
   - 各シーンの Spawner およびシーン配置 `Mold` を起点に、`[Mold("論理パス")]` の依存グラフを幅優先で辿り、そのシーンから到達可能な `Mold` だけを `Assets/SPELs-DIecast/Generated/Catalog_<SceneGUID>.asset` に記録します。`Resources` フォルダを使わないため、未参照の `Mold` が不要に Player ビルドへ含まれません。
3. **IL2CPP ストリッピング保護（`EventHubLinkerProcessor`）**:
   - Player ビルド時に `[EventHub]` 型と全 `Mold` のスコープ型を収集し、`link.xml` を自動生成して IL2CPP コードストリッピングによる型消失を防ぎます。
4. **多段ガードによる早期検出**:
   - シーン配置時点の即時検査（`PlacedMoldChecker`、`0.6.1`）、アセット変更・再コンパイル時検査（`MoldAssetPostprocessor`）、再生直前ガード（`MoldPlayGuard`）、ビルド直前ガード（`MoldBuildGuard` / `LifetimeSceneProcessor`）により、契約違反を実行前に確実に遮断します。
