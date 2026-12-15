---
title: Core Concepts（中核概念と設計思想）
description: 個体単位のDIスコープ、Moldと通常Prefabの使い分け、LifetimeObjectとUsageLifetimeの寿命境界、Editor事前生成。
---

# Core Concepts（中核概念）

SPELs-DIecast を迷わず使いこなすための **4 つの概念** を解説します。

> **用語メモ**: 本リファレンスでは、Mold から生成された 1 つのインスタンスを **「個体」**、プールされた個体の 1 回分の使用期間（`Spawn`〜`EndRequest`）を **「貸出」** と呼びます。

---

## 1. 個体単位の DI スコープと親子階層

Unity では同じ Prefab から作った複数インスタンス（ウィンドウ、リスト項目、アクターなど）が同時に存在します。シーン単一の DI コンテナだけでは個体同士でイベントや状態が混線しやすくなります。

SPELs-DIecast では、**1 つの `Mold` インスタンスが 1 つの独立した DI スコープ（`LifetimeObject`）** を持ちます。

```mermaid
flowchart TB
    Root["RootLifetimeScope\n(シーン起動時に自動構築)"]
    Parent["シーン配置 Mold (親)"]
    Child["シーン配置 Mold (子)"]
    Spawn1["生成個体 1\n(独立スコープ + 専用EventPort)"]
    Spawn2["生成個体 2\n(独立スコープ + 専用EventPort)"]

    Root --> Parent
    Parent --> Child
    Parent --> Spawn1
    Parent --> Spawn2
```

- **兄弟個体間の分離**: 同じ親から生まれた生成個体 1 と生成個体 2 はそれぞれローカルなスコープに `EventPort<T>` やサービスを登録するため、互いに混線しません。
- **親スコープからの継承**: 子スコープは親スコープ（および `RootLifetimeScope`）に登録された共通サービスや上位イベント通信路をそのまま注入して利用できます。

---

## 2. `Mold` と通常 Prefab の使い分け

**`Mold`（モールド：鋳型）** とは、**「パラメータ注入前の抽象化プレハブ」** を指します。`Mold` 配置フォルダ（既定 `Assets/DIecastMolds`）に置いた Prefab はルートに `MoldMetadata` を持ち、スコープ型・引数契約（`[MoldArgument]` 0〜3個）・部品一覧を保持します。

> 名前空間には見つけやすい一般名詞 `DIecast.Prefabs` を使いつつ、通常の Prefab と混同しないよう型名・属性名に `Mold` を残しています（詳しい設計意図はリポジトリ側ドキュメントを参照）。

| 観点 | 通常の Unity Prefab（`PrefabRoot` 外） | `Mold`（`PrefabRoot` 配下） |
|---|---|---|
| **いつ使うか** | ボタンや装飾など、独自の DI スコープや引数契約が要らない見た目・部品のまとまり | 独立した DI スコープ・型付き生成引数・プール再利用・終了契約を持たせたい単位 |
| **他の `Mold` への Prefab 入れ子** | **可能**（部品サブ Prefab として自由に配置可） | **禁止**（`Mold` 内に別 `Mold` を入れ子にするとエラー。シーン配置か `Factory` で生成する） |
| **生成・配置手段** | 通常の Unity ワークフロー | `[Mold("論理パス")]` の `Factory` / `PooledFactory`、またはシーン直接配置 |
| **メタデータ** | なし | ルートに `MoldMetadata` を自動付与 |

---

## 3. 2種類の `Lifetime` の区別：`LifetimeObject` vs `UsageLifetime`

「Lifetime」を含む 2 つの公開型は生存期間がまったく異なります。

| 比較軸 | `DIecast.Scopes.LifetimeObject` | `DIecast.Lifetimes.UsageLifetime` |
|---|---|---|
| **正体** | 個体単位の物理 DI コンテナスコープ（VContainer `LifetimeScope` 派生） | `Spawn` から `EndRequest` までの **1 回の貸出期間ごとの購読寿命** |
| **生成・破棄** | `GameObject` 初回生成時に `Build` され、`Destroy` まで存続 | 貸出ごとに新規生成され、**終了・返却時に即座に破棄（Dispose）** |
| **`PooledFactory` 再利用時** | **破棄されずプールに保持**（2回目以降は `Instantiate` と `Build` をやり直さない） | **返却時に破棄して登録済み購読を一括解除し、次回貸出で別インスタンスへ切替** |
| **主な用途** | `Install` / `Register` でスコープ構成を定義 | `Subscribe` 内で `.AddTo(context.Lifetime)` として R3 購読等を登録 |

### プール再利用時の寿命境界（実コードの処理順）

`PooledFactory` では、**1 つの `LifetimeObject` の上で複数の `UsageLifetime` が直列に入れ替わります**。終了時は `UsageLifetime` 破棄（購読解除）→ `Release()` → 非表示化 → 旧期間 Hub 完了化の順で進みます。

```mermaid
sequenceDiagram
    participant Spawner as Spawner<br/>(PooledFactory)
    participant LO as LifetimeObject<br/>GameObject + 固定DIコンテナ
    participant UL as UsageLifetime<br/>1貸出の購読寿命 + 期間専用Hub
    participant Comp as スコープ内部品<br/>(MonoBehaviour)

    Note over Spawner,Comp: 初回貸出 (1回目の Spawn)
    Spawner->>LO: 初回のみ Instantiate + Build()
    LO->>UL: UsageLifetime (1回目) を新規作成
    LO->>Comp: Injection(引数1) → UpdateView<br/>→ Subscribe(1回目) → 表示ON (初回Awake)
    Note over UL,Comp: 使用中 (1回目)<br/>購読は 1回目の UsageLifetime に紐づく
    Comp->>LO: hub.End.OnNext(new EndRequest())
    LO->>UL: 1. UsageLifetime (1回目) 破棄 (購読解除)
    LO->>Comp: 2. Release() → 3. 表示OFF
    LO->>UL: 4. 旧期間Hub 完了化 → 5. 引数クリア (プール待機)

    Note over Spawner,Comp: 再貸出 (2回目の Spawn — Instantiate / Build なし)
    Spawner->>LO: プールから既存 LifetimeObject を取得
    LO->>UL: UsageLifetime (2回目) を新規作成 (別インスタンス)
    LO->>Comp: Injection(引数2) → UpdateView<br/>→ Subscribe(2回目) → 表示ON (Awake再実行なし)
    Note over Spawner,Comp: LifetimeObject は同一のまま、<br/>UsageLifetime だけが 1回目 → 2回目 へ切り替わる
```

::: danger 再利用バグを防ぐ鉄則
1. **可変の生成引数は必ず `Injection(InjectableResolver)` で毎回受け取る**: 固定 DI コンテナ内の `Singleton` コンストラクタで初回引数をキャッシュすると、2回目の貸出時に古い引数が残ります。
2. **R3 の購読は必ず `.AddTo(context.Lifetime)` に登録する**: `GameObject` 破棄寿命（`destroyCancellationToken` 等）に紐づけると、プール返却時に `GameObject` は `Destroy` されないため購読が解除されず、再貸出時に二重購読になります。
:::

---

## 4. Editor 事前生成（パフォーマンス判断のための背景）

個体生成のたびに `GetComponentsInChildren` で階層を再走査すると、部品数や生成数が増えたときに CPU 時間や GC 割り当てが膨らみやすくなります。SPELs-DIecast は **Prefab 内の部品一覧・Factory 対応付け・シーン到達カタログ** を Editor 時に事前保存し、実行時は個体ごとの階層再走査を行わず保存済み配列と辞書参照から部品を引きます。

- スコープ型の名前解決（スポーナー登録時の `Type.GetType`）や `[EventHub]` 初回解析、および VContainer 自体のコンテナ構築は実行時に行われます。
- 事前生成と検証ガードの詳しい動作・エラー対処は **[Diagnostics & Guards](/diagnostics)** を参照してください。
