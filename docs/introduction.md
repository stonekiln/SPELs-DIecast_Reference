---
title: はじめに（事前知識と設計思想）
description: DI と R3 のイベントの基本、通常の DI との違い、SPELs-DIecast の設計思想（イベント群）、コンポーネントと DI コンテナの図、HP の例、強み。
---

# はじめに（事前知識と設計思想）

このページは、SPELs-DIecast を初めて使う人が、**使い方に入る前に「何を目指した仕組みなのか」をつかむ**ためのページです。DI（依存性注入）もイベントも初めてで構いません。読む時間の目安は 5〜10 分です。

---

## 1. 事前知識（軽く）

SPELs-DIecast は、**DI（依存性注入）** と **R3 のイベント** の 2 つの上に作られています。細かい使い方を覚える必要はありません。次の 2 つの考え方だけ知っていれば、このサイトは読めます。

### 1.1 DI（依存性注入）とは

部品が必要とする相手を、**自分で作らず、外から渡してもらう**仕組みです。渡す役目を持つのが **DI コンテナ**です。使う側は、次の 2 ステップで考えます。

1. **登録**: 「これを渡せます」と、コンテナに伝えておく。
2. **注入**: 必要とする部品が、コンテナから受け取る。

```csharp
// 1. 登録: コンテナに「ScoreService を渡せる」と伝える（VContainer の書き方）
containerBuilder.Register<ScoreService>(Lifetime.Singleton);
containerBuilder.Register<ScoreView>(Lifetime.Singleton);

// 2. 注入: ScoreView は、ScoreService を自分で作らず、コンテナから受け取る
public class ScoreView
{
    readonly ScoreService scoreService;

    public ScoreView(ScoreService scoreService)
    {
        this.scoreService = scoreService;
    }
}
```

### 1.2 R3 のイベント

「何かが起きたことを知らせる側」と「それを知りたい側」を、お互いを知らないまま結ぶ仕組みです。送る側は `OnNext` で値を流し、受ける側は `Subscribe` で待ち受けます。

```csharp
var scoreChanged = new Subject<int>();

// 受ける側: 値が流れてきたら実行する処理を登録する（購読）
scoreChanged.Subscribe(score => Debug.Log("Score: " + score));

// 送る側: 値を流す。購読している側に届き、Console に「Score: 10」と出る
scoreChanged.OnNext(10);
```

購読は、使い終わったら解除します（解除しないと、不要になったあとも処理が呼ばれ続けます）。SPELs-DIecast では、この解除を自動で行います。

### 1.3 さらに学ぶ

それぞれの詳しい使い方は、公式の資料を参照してください。

- **VContainer**（DI コンテナ）: [公式ドキュメント（日本語）](https://vcontainer.hadashikick.jp/ja/) / [English](https://vcontainer.hadashikick.jp/)
- **R3**（イベント）: 専用のドキュメントサイトは無く、[GitHub の README](https://github.com/Cysharp/R3) が公式の解説です（英語）。このサイトを読むうえで役に立つ節は、次のとおりです。
  - [Core Interface](https://github.com/Cysharp/R3#core-interface)（`Subscribe` や `OnNext` の基本）
  - [Subjects](https://github.com/Cysharp/R3#subjectsreactiveproperty)（`Subject` と `ReactiveProperty`）
  - [Disposable](https://github.com/Cysharp/R3#disposable)（購読の解除）
  - [Operator Reference](https://github.com/Cysharp/R3#operator-reference)（`Where` などの演算子の一覧）
  - [Unity](https://github.com/Cysharp/R3#unity)（Unity での使い方）

---

## 2. 通常の DI と SPELs-DIecast の違い

DI で登録するものは、ふつう**サービスや部品のインスタンス**です。部品どうしは、注入された相手のメソッドを**直接呼んで**やり取りします。

SPELs-DIecast で登録するものは、**さまざまな `record` をメッセージとして送るイベントの通り道（`EventPort<T>`）の一群**です。部品どうしは、相手を呼ぶのではなく、**イベントを送る・受ける**ことでやり取りします。

| | 通常の DI | SPELs-DIecast |
|---|---|---|
| **登録するもの** | サービスや部品のインスタンス | メッセージ（`record`）を流すイベントの通り道の一群 |
| **部品どうしのやり取り** | 注入された相手のメソッドを直接呼ぶ | イベントを送る・受ける |
| **相手について知っていること** | 相手の型とメソッド | イベントの型だけ |
| **部品のメソッド** | 外から呼ばれるものは `public` | ほとんど `private`（外からはイベントでだけ作用する） |

---

## 3. 設計思想と狙い

### イベント群とは

SPELs-DIecast では、**それぞれのコンポーネントが持つ機能を、イベントとして外へ取り出します。** 取り出したイベントのまとまりが、そのコンポーネントの**窓口**になります。このサイトでは、このまとまりを**イベント群**と呼びます（英語では `EventHub`）。

::: tip イベント群は「契約」に近い考え方です
イベント群は、メッセージングやインターフェースの設計でよく使われる「契約」の考え方に近いものです。コンポーネントの中身（実装）ではなく、「外から何を頼め、何が起きたと知らされるか」という約束だけを、型として取り出したものです。約束が変わらない限り、中身は自由に作り替えられます。
:::

### 外からの作用は、イベントだけにする

SPELs-DIecast を使うプロジェクトでは、コンポーネントのメソッドを、**ほとんどすべて `private` にします。** 外からの干渉は、イベントを通した作用だけに限ります。

こうすると、次の 2 つができるようになります。

1. **コンポーネントの中の処理を変えても、外へ影響しません。** 外から見えるのはイベントだけなので、イベントが同じなら、中身はいくらでも書き換えられます。
2. **機能のまとまりを、コンポーネントの型に左右されずに分けられます。** 1 つのコンポーネントの機能を 2 つに分けたり、2 つを 1 つに合わせたりしても、イベント群が同じなら、ほかのコンポーネントは変更が要りません。

### たとえ話：レストランの注文伝票

レストランで、ホールの人がキッチンの人に「そこの人、あの鍋を火にかけて」と**直接**指示すると、キッチンの分担が変わるたびに、ホールの指示の出し方も変わってしまいます。

注文伝票（`record`）を出す形なら、ホールは「伝票を出す」だけです。キッチンの中で、誰が何を担当するか、1 人で作るか 3 人で分けるかが変わっても、**伝票が同じなら、ホールは何も変えなくて済みます。** 伝票の決まりが、イベント群にあたります。

### コード上の形

イベント群は、コードでは `[EventHub]` を付けた `record` で、関連する `EventPort<T>` をまとめて表します。ポートが 1 つだけの小さなコンポーネントなら、`EventPort<T>` を 1 つだけ使う形で十分です。

::: info `public` のメソッドがまったく無いわけではありません
`Injection` や `Subscribe` など、SPELs-DIecast が呼び出すためのメソッドは `public` です。これらは、フレームワークがコンポーネントを初期化するための決まった入り口で、ほかのコンポーネントが呼ぶものではありません。
:::

---

## 4. 図：コンポーネント A・B と DI コンテナ

HP を管理する**コンポーネント A**と、HP バーを表示する**コンポーネント B**が、DI コンテナの中のイベント群を通して作用し合う様子を、2 つの図で示します。

### 図 1：登録と注入

DI コンテナは、イベント群を 1 つ持っています。A と B は、**同じイベント群**を注入されます。

```mermaid
flowchart TB
    subgraph Container["DI コンテナ（個体のスコープ）"]
        Hub["イベント群（EventHub）\n・HP が変わった（HpChangedEvent）\n・ダメージを与えられた（DamageRequestedEvent）"]
    end
    A["コンポーネント A\n（HP を管理する）"]
    B["コンポーネント B\n（HP バーを表示する）"]

    Container -->|"注入：同じイベント群を渡す"| A
    Container -->|"注入：同じイベント群を渡す"| B
```

### 図 2：実行時のやり取り

A と B は、**お互いを知りません。** 知っているのは、イベントの型だけです。

```mermaid
flowchart TB
    A["コンポーネント A\n（HP を管理する）"]
    Hub["イベント群（DI コンテナ内）"]
    B["コンポーネント B\n（HP バーを表示する）"]

    B -.->|"① 先に購読する（Subscribe）"| Hub
    A -->|"② HpChangedEvent を送る（OnNext）"| Hub
    Hub -->|"③ HpChangedEvent を届ける"| B
```

A は B を呼ばず、B は A を参照しません。2 つをつないでいるのは、イベント群の中のイベントだけです。

---

## 5. 具体例：HP と HP バー

### 直接呼び合う書き方（比較用）

HP バーが `Health` 型を直接知っていて、攻撃する側も `Health` のメソッドを直接呼びます。

```csharp
public class Health : MonoBehaviour
{
    public int Current { get; private set; } = 100;
    public int Max { get; } = 100;

    // 外から直接呼ばれる public メソッド
    public void Damage(int amount) => Current = Mathf.Max(0, Current - amount);
}

public class HpBar : MonoBehaviour
{
    [SerializeField] Health health;   // Health 型を直接参照している
    [SerializeField] Image fill;

    void Update() => fill.fillAmount = health.Current / (float)health.Max;
}

// 攻撃する側: health.Damage(10);   ← Health という型に依存する
```

`Health` の中身（たとえばシールドを足して、ダメージの計算を変える）を変えると、`Damage` を呼んでいるすべての場所に影響が出るおそれがあります。

### イベントでやり取りする書き方

**① イベント群を定義します**（スコープごとに 1 か所にまとめます）。

```csharp
using DIecast.Events;
using VContainer;
using VContainer.Unity;

public sealed record DamageRequestedEvent(int Amount) : EventObject;
public sealed record HpChangedEvent(int Current, int Max) : EventObject;

[EventHub]
public sealed record HealthEventHub(
    EventPort<DamageRequestedEvent> DamageRequested,
    EventPort<HpChangedEvent> HpChanged);

public sealed class HealthEventInstaller : IInstaller
{
    public void Install(IContainerBuilder builder)
    {
        builder.RegisterEventHub<HealthEventHub>();
    }
}
```

**② コンポーネント A（HP を管理する）**。メソッドは `private` です。

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;

public sealed class Health : MonoBehaviour, ISubscriberComponent
{
    [SerializeField] int max = 100;

    int current;
    EventPort<DamageRequestedEvent> damageRequested;
    EventPort<HpChangedEvent> hpChanged;

    public void Injection(InjectableResolver resolver)
    {
        resolver.Inject(out damageRequested);
        resolver.Inject(out hpChanged);
    }

    public void Subscribe(SubscriptionContext context)
    {
        current = max;
        damageRequested.Subscribe(e => ApplyDamage(e.Amount)).AddTo(context.Lifetime);
        context.Subscribed.Subscribe(() => hpChanged.OnNext(new HpChangedEvent(current, max)));
    }

    // 外からは呼べない。ダメージは DamageRequestedEvent を通してだけ届く
    void ApplyDamage(int amount)
    {
        current = Mathf.Max(0, current - amount);
        hpChanged.OnNext(new HpChangedEvent(current, max));
    }
}
```

**③ コンポーネント B（HP バーを表示する）**。`Health` を知りません。

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;
using UnityEngine.UI;

public sealed class HpBar : MonoBehaviour, ISubscriberComponent
{
    [SerializeField] Image fill;

    EventPort<HpChangedEvent> hpChanged;

    public void Injection(InjectableResolver resolver)
    {
        resolver.Inject(out hpChanged);
    }

    public void Subscribe(SubscriptionContext context)
    {
        hpChanged
            .Subscribe(e => fill.fillAmount = e.Current / (float)e.Max)
            .AddTo(context.Lifetime);
    }
}
```

**④ 攻撃する側**は、イベントを送るだけです。

```csharp
damageRequested.OnNext(new DamageRequestedEvent(10));
```

### 中身を分けても、外は変わらない

あとで、`Health` を「HP の管理」と「シールドによる軽減」の 2 つのコンポーネントに分けたくなったとします。2 つとも `DamageRequestedEvent` と `HpChangedEvent` で作用すれば、**`HpBar` と攻撃する側は、1 行も変更しません。** 逆に、2 つを 1 つに戻す場合も同じです。機能のまとまりは、イベント群が決めていて、コンポーネントの型が決めているのではないからです。

---

## 6. この設計の強み

- **内部の変更が外へ漏れない。** 変更の影響が、そのコンポーネントの中に収まります。
- **機能の分割・統合・差し替えがしやすい。** コンポーネントの型に縛られず、イベント群を保ったまま組み替えられます。
- **部品を単体で試しやすい。** テストでは、イベントを送って、返ってくるイベントを確かめるだけで済みます。
- **「できること」の一覧が、仕様書になる。** スコープごとのイベント群（推奨構成では `DependencyConfig` の `Event/`。[Getting Started](/getting-started) を参照）を見れば、そのオブジェクトに何を頼め、何が起きるかが分かります。
- **起きていることを 1 か所で観察できる。** イベントの通り道を購読すれば、そのスコープで起きた作用をまとめて確かめられます。
- **個体ごとに閉じる。** 同じ Prefab を何個出しても、イベントは個体ごとのスコープに閉じるので、混ざりません（[Core Concepts](/concepts)）。

::: warning 注意点もあります
- **処理の流れを追いにくくなります。** 送る側から受ける側へ、関数の呼び出しをたどって移動できないので、「このイベントを誰が受けているか」を探す必要があります。
- **イベントの粒度を設計する必要があります。** 細かすぎるとイベントが増え、粗すぎると窓口の意味が薄れます。

そのほかの利点・不利な点は、[概要](/#merits)にまとめています。
:::

---

## 7. 次に読むページ

1. **[Getting Started](/getting-started)**: 導入して、最小サンプルを動かします。
2. **[Core Concepts](/concepts)**: 個体のスコープ、Mold、購読の寿命を理解します。
3. **[Events & EventHub](/events)**: イベントの送受信と、イベント群（`[EventHub]`）の詳細です。
