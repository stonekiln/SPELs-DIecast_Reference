---
title: Core Concepts（中核概念と設計思想）
description: 個体単位のDIスコープ、Moldと通常Prefabの使い分け、購読の寿命、Moldの自動収集と事前シリアライズ。
---

# Core Concepts（中核概念）

SPELs-DIecast を迷わず使うための **4 つの概念** を解説します。

> **用語メモ**: 本リファレンスでは、Mold から生成された 1 つのインスタンスを **「個体」**、プールされた個体の 1 回分の使用期間（`Spawn`〜`EndRequest`）を **「貸出」** と呼びます。

---

## 1. 個体単位の DI スコープと親子階層

Unity では、同じ Prefab から作った複数のインスタンス（ウィンドウ、リスト項目、アクターなど）が同時に存在します。シーン全体で 1 つの DI コンテナだけを使うと、個体同士でイベントや状態が混ざりやすくなります。

SPELs-DIecast では、**Mold から作られた 1 つ 1 つの「個体」が、それぞれ自分だけの DI スコープを持ちます。**

### 個体は「物理」と「抽象」が重なったもの

1 つの個体は、次の 2 つが 1 組になったものです。

| 層 | 実体 | 中身 |
|---|---|---|
| **物理** | Mold から作られた `GameObject` の階層 | 見た目、`MonoBehaviour` の部品 |
| **抽象** | スコープ（`LifetimeObject`） | その個体専用の DI コンテナ、`EventPort`、使用期間 |

物理の階層だけでも、スコープだけでも、個体とは呼びません。2 つが重なって、はじめて 1 つの個体になります。

```mermaid
flowchart TB
    subgraph Individual["1 つの個体（Mold から作られる）"]
        direction TB
        Abstract["抽象: スコープ（LifetimeObject）\nDI コンテナ・EventPort・使用期間"]
        Physical["物理: Mold の GameObject 階層\n見た目・MonoBehaviour の部品"]
        Abstract <-->|"重なって 1 個体"| Physical
    end
```

### 親子は、物理と抽象の両方で同じ向きにそろう

個体は階層になります。**子の個体は、親の個体の「中」に作られます。** 物理は親の階層の下に、抽象は親のスコープの下に置かれ、両方の親子関係が一致します。

```mermaid
flowchart TB
    subgraph Root["Root（シーン起動時に自動構築。RootLifetimeScope）"]
        direction TB
        subgraph Parent["親の個体"]
            direction TB
            ParentLayers["抽象: 親のスコープ（共通のサービス・イベントを持つ）\n物理: 親の Mold の階層"]
            subgraph Child2["子の個体 2"]
                Child2Layers["抽象: 子 2 のスコープ\n物理: 子 2 の Mold の階層"]
            end
            subgraph Child1["子の個体 1"]
                Child1Layers["抽象: 子 1 のスコープ\n物理: 子 1 の Mold の階層"]
            end
        end
    end
```

- **兄弟の個体は分離される**: 子の個体 1 と 2 は、それぞれ自分のスコープに `EventPort<T>` やサービスを登録するので、互いに混ざりません。
- **親からは継承される**: 子のスコープは、親のスコープ（と Root）に登録された共通のサービスやイベントを、そのまま注入されて使えます。
- **親が終了すると、子も終了する**: 親の個体が終わるとき、その中の子の個体も先に終了します。

### 個体の作られ方（3 種類）

実際に作られるものは、個体の種類で少し違います。

| 種類 | 抽象（スコープ）の置き場所 | 物理（Mold の階層）の置き場所 | 親のスコープ |
|---|---|---|---|
| **Root** | シーン起動用の `GameObject` に付く | なし | なし |
| **シーンに配置した Mold** | 置いた Mold の `GameObject` に、**スコープが直接付く**（物理と抽象が同じ `GameObject`） | 置いた場所のまま | 最も近い親の配置 Mold。無ければ Root |
| **`Factory` / `PooledFactory` で生成した Mold** | 親のスコープの `GameObject` の子に、スコープ用の `GameObject` が作られる | **Spawner の `Transform` の下**に、Mold の実体が置かれる | Spawner が属するスコープ（シーン直下の Spawner なら Root） |

生成した Mold では、スコープ用の `GameObject` と Mold の実体が別の `GameObject` ですが、1 組として生成・表示・終了・プールへの返却をそろえて行うので、利用者は 1 個の個体として扱えます。Spawner は親の個体の部品なので、**子の Mold の実体は、親の Mold の階層の中に現れます。**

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

::: tip 慣れてきたら：パラメーターは ScriptableObject にするのがおすすめです
ここでは仕組みを追いやすくするため、パラメーターを `[Serializable]` な `struct`（`BallSpec`）にして、Spawner の Inspector に直接入力しています。慣れてきたら、パラメーターを **`ScriptableObject`**（アセット）にして、`Spawn` にはその参照を渡す形をおすすめします。

- ボールの種類ごとに「バスケットボール」「サッカーボール」といったアセットを作れるので、数値の調整を Inspector で、コードを触らずに行えます。
- 同じ値を複数の場所から参照でき、置いた Mold の引数（Inspector 入力）にもそのまま使えます。
- 渡されるのは共有アセットの参照なので、実行中に書き換えず、読み取り専用として使ってください。
- **実行中に変わる値（残りの耐久値、現在の速度など）は、アセットに書き込まず、実行用のデータ（個体ごとのフィールドや状態クラス）に分けてください。** アセットを書き換えると、同じアセットを使うすべての個体に影響します（Editor では、書き換えた値が Play 終了後も残ることもあります）。アセットには「初期値・設定値」だけを置き、`Injection` や `UpdateView` で、個体ごとの実行用データへコピーして使うのが安全です。

```csharp
using UnityEngine;

[CreateAssetMenu(menuName = "Sports/Ball Spec")]
public sealed class BallSpecAsset : ScriptableObject
{
    public Texture2D Texture;
    public float Bounciness;
    public float Mass;
}
```

`[MoldArgument(typeof(BallSpecAsset))]` と `PooledFactory<Action<BallSpecAsset>>` のように、引数の型を `BallSpecAsset` に置き換えるだけで、ほかの仕組みは同じです。
:::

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

### プールで再利用されるときの流れ（機能を 2 つずつ見る）

`PooledFactory` で作った個体は、使い終わるとプールへ戻り、次の `Spawn` で再利用されます。この間、いくつかの機能が連動して動きます。連動の全体を一度に見ると複雑なので、関係の深い 2 つずつに分けて説明します。

#### ① Spawner と個体：貸し出しと返却

個体そのもの（`GameObject` と DI コンテナ）は、プールに残って使い回されます。

```mermaid
sequenceDiagram
    participant Spawner as Spawner（PooledFactory）
    participant Unit as 個体（スコープ＋Mold）

    Spawner->>Unit: 1 回目の Spawn（プールが空）
    Note over Unit: 新規に作る（Instantiate と Build）
    Unit-->>Spawner: 使用開始
    Unit->>Spawner: EndRequest を受けて、プールへ戻る
    Spawner->>Unit: 2 回目の Spawn（プールに待機中の個体あり）
    Note over Unit: 作り直さず、そのまま再利用する
```

#### ② 個体と使用期間：個体は同じまま、使用期間だけ入れ替わる

「使用期間」は、`Spawn` から終了までの 1 回分の期間です。購読の寿命は、この使用期間に紐づきます（`context.Lifetime`）。

```mermaid
sequenceDiagram
    participant Unit as 個体（作り直さない）
    participant Period as 使用期間（context.Lifetime）

    Unit->>Period: 1 回目の貸し出し：使用期間 1 を新しく作る
    Note over Period: 使用期間 1 の間だけ購読が有効
    Unit->>Period: 終了：使用期間 1 を破棄する
    Unit->>Period: 2 回目の貸し出し：使用期間 2 を、別のものとして新しく作る
    Note over Period: 前の貸し出しの購読は残っていない
```

#### ③ 部品と使用期間：購読の登録と一括解除

`AddTo(context.Lifetime)` で登録した購読は、使用期間が破棄されるときにまとめて解除されます。

```mermaid
sequenceDiagram
    participant Part as 部品（MonoBehaviour）
    participant Period as 使用期間

    Part->>Period: Subscribe の中で購読を AddTo で登録する
    Note over Part,Period: 使用中は、イベントが部品に届く
    Period->>Part: 終了時に、登録された購読を登録順に解除する
    Note over Part,Period: 再貸し出しでは、新しい使用期間へ登録し直す
```

#### ④ Spawner と部品：貸し出しのたびに、新しい引数が注入される

個体が同じでも、`Spawn` で渡した引数は貸し出しごとに差し替わります。

```mermaid
sequenceDiagram
    participant Spawner as Spawner
    participant Part as 部品（Injection）

    Spawner->>Part: Spawn(引数 A)
    Note over Part: Injection で引数 A を受け取る
    Spawner->>Part: （返却のあと）Spawn(引数 B)
    Note over Part: Injection がもう一度呼ばれ、引数 B を受け取る
```

#### 終了のときの後始末の順序

終了を要求すると（`hub.End.OnNext(new EndRequest())`）、次の順に進みます。

1. 子の個体を先に終了する。
2. 使用期間を破棄して、`AddTo` で登録した購読を解除する。
3. `Release()` を、登録の逆順で呼ぶ。
4. 個体を非表示にする。
5. その貸し出しの `LifecycleEventHub` を閉じ、引数の参照をクリアする。
6. プールへ戻る（待機数が上限に達していれば破棄される）。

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
