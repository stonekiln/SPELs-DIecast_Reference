---
title: Core Concepts（中核概念と設計思想）
description: 個体単位のDIスコープ、Moldと通常Prefabの使い分け、購読の寿命、Moldの自動収集と事前シリアライズ。
---

# Core Concepts（中核概念）

SPELs-DIecast を迷わず使うための **4 つの概念** を解説します。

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

**`Mold`（モールド：鋳型）** は、「同じ種類のオブジェクトを、パラメータだけ変えて何個も作る」ための Prefab です。

### 例：バスケットボールとサッカーボール

球技のゲームで、バスケットボール、サッカーボール、テニスボールなど、いろいろなボールを出したいとします。

- **従来のやり方**: ボールの種類ごとに `BasketBall.prefab`、`SoccerBall.prefab`、`TennisBall.prefab` を作ります。どれも「球体・`Rigidbody`・`Collider`・見た目・挙動のスクリプト」という同じ構造なので、部品を 1 つ足すたびに全部の Prefab を直すことになります。
- **SPELs-DIecast のやり方**: 「ボール」という **1 つの Prefab（Mold）** だけを `Ball.prefab` として保存します。ボールごとに違うもの（テクスチャ、反発係数、質量など）は、**生成時に渡す引数**として管理します。

```csharp
using System;
using UnityEngine;

// ボール 1 個ぶんのパラメータ。ボールの種類は、この値の違いだけで表す。
[Serializable]
public struct BallSpec
{
    public Texture2D Texture;
    public float Bounciness;
    public float Mass;
}
```

```csharp
using DIecast.Prefabs;
using DIecast.Scopes;

// Ball.prefab のスコープ型。受け取る引数の型を宣言する。
[MoldArgument(typeof(BallSpec))]
public sealed class BallLifetime : LifetimeObject
{
    protected override void Install(ContainerInstaller installer) { }

    protected override void Register(ComponentRegister register)
    {
        register.ComponentInChild<BallSetup>();
    }
}
```

```csharp
using DIecast.Lifetimes;
using DIecast.Scopes;
using UnityEngine;

// 受け取った BallSpec を、ボールの見た目と物理へ反映する。
public sealed class BallSetup : MonoBehaviour, IViewUpdater
{
    [SerializeField] Renderer ballRenderer;
    [SerializeField] Rigidbody body;
    [SerializeField] Collider ballCollider;

    BallSpec spec;

    public void Injection(InjectableResolver resolver)
    {
        resolver.Inject(out spec);
    }

    public void UpdateView(ViewContext context)
    {
        ballRenderer.material.mainTexture = spec.Texture;
        ballCollider.material.bounciness = spec.Bounciness;
        body.mass = spec.Mass;
    }
}
```

```csharp
using System;
using DIecast.Prefabs;
using UnityEngine;

public sealed class BallSpawner : MonoBehaviour, ILifetimeSpawner
{
    [SerializeField] BallSpec basketball;
    [SerializeField] BallSpec soccerBall;

    [Mold("Sports/Ball")] PooledFactory<Action<BallSpec>> ballPool;

    public void SpawnConfigure(SpawnerBuilder builder)
    {
        builder.Register().Inject(out ballPool, maxRetained: 16);
    }

    public void ThrowBasketball() => ballPool.Spawn(basketball);
    public void KickSoccerBall() => ballPool.Spawn(soccerBall);
}
```

ボールの種類を増やすときは、`BallSpec` の値を 1 組増やすだけです。ボールの構造（部品の追加など）を変えるときは、`Ball.prefab` を 1 つ直せば、すべての種類に反映されます。生成された 1 個ずつのボールは、それぞれ独立した DI スコープとイベントの通り道を持つので、ボール同士で状態が混ざりません。

### Mold と通常 Prefab の使い分け

`Mold` 配置フォルダ（既定 `Assets/DIecastMolds`）に置いた Prefab は、ルートに `MoldMetadata` が付き、スコープ型・引数の型（`[MoldArgument]` 0〜3個）・部品の一覧を保持します。上の `Ball.prefab` がこれにあたります。一方、ボールの影の丸や装飾のような「自分だけの引数や DI スコープが要らない見た目のまとまり」は、通常の Prefab のままで構いません。

| 観点 | 通常の Unity Prefab（Mold 配置フォルダの外） | `Mold`（Mold 配置フォルダの中） |
|---|---|---|
| **いつ使うか** | ボタンや装飾など、独自の DI スコープや引数が要らない、見た目・部品のまとまり | 個体ごとに独立した DI スコープ、型付きの生成引数、プール再利用、終了の手順を持たせたい単位（上の例の「ボール」） |
| **Prefab の入れ子** | **可能**（部品のサブ Prefab として自由に置ける） | 別の `Mold` を中に入れ子にすることは**禁止**（エラーになる）。別の `Mold` は、シーン配置か `Factory` で生成する |
| **生成・配置の手段** | 通常の Unity の方法 | `[Mold("論理パス")]` の `Factory` / `PooledFactory`、またはシーンへの直接配置 |
| **メタデータ** | なし | ルートに `MoldMetadata` が自動で付く |

::: tip Factory の引数は、できるだけシリアライズ可能な型にする
`Mold` をシーンへ直接置く場合、引数は Inspector から入力するので、Unity がシリアライズできる型でなければ置けません。`Factory` / `PooledFactory` だけで生成する Mold なら制限はありませんが、**引数の型は `[Serializable]` な `struct` / `class`（上の `BallSpec` のような型）にしておく**と、あとからシーンへ置きたくなったときにも使えます。詳しくは [Prefabs, Molds & Preview](/prefabs-and-molds#serializable-arguments) を参照してください。
:::

---

## 3. 購読の寿命：`AddTo(context.Lifetime)` だけ覚える

個体のスコープ（`LifetimeObject`）は、DI コンテナと、その個体の部品の一覧を持ちます。購読（R3 の `Subscribe`）の寿命は、**`Subscribe` メソッドの中で `.AddTo(context.Lifetime)` を付けるだけ**で、個体の使用期間に合わせられます。

- 個体が使われている（アクティブな）間だけ、購読が有効になります。
- 個体が終了して非表示になる（プールへ返る）ときに、`AddTo` で登録した購読がすべて自動で解除されます。
- プールで再利用されたときは、新しい使用期間の購読として、`Subscribe` がもう一度呼ばれます。

```csharp
public void Subscribe(SubscriptionContext context)
{
    greetEvents.Subscribe(greet => Debug.Log(greet.Message)).AddTo(context.Lifetime);
}
```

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

## 4. Mold の自動収集と事前シリアライズ

SPELs-DIecast は、ゲームの中で使う Mold を、Editor が自動で集めて、あらかじめシリアライズしておきます。

- **集める対象**: シーンに配置した Mold、`[Mold("...")]` で指定された Mold、そして Mold 同士の参照をたどって見つかる Mold です。
- **保存されるもの**: 各 Mold の部品の一覧、Factory フィールドと Prefab の対応、シーンから到達できる Mold のカタログです。Play の開始時とビルドの前に、自動で更新されます。
- **利用者がすること**: Mold を所定のフォルダに置き、コードに `[Mold("...")]` を書くだけです。

補足として、どのシーンからも、どの Mold からも参照されない Mold は、ゲーム内で使われないテスト用の Mold とみなされ、カタログに載らず、ビルドにも含まれません。

事前生成と検証の詳しい動作とエラーの対処は、**[Diagnostics & Guards](/diagnostics)** を参照してください。
