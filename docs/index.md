---
title: Overview（概要・全体像）
description: SPELs-DIecast (com.stonekiln.spels-diecast 1.1+) の概要、最小コード例、向くケース・向かないケース、依存性注入×イベント駆動の利点と不利な点、4機能群とドキュメント案内。
---

# SPELs-DIecast リファレンス

**SPELs-DIecast**（`com.stonekiln.spels-diecast`、`1.1+`、MIT License）は、**多様なオブジェクトの管理と、それらの相互作用を、依存性注入（DI）とイベント駆動のリアクティブなプログラミングで整理する** Unity 用フレームワークです（**Unity 6（`6000.3+`）**）。Prefab 単位の DI スコープ、引数付きの生成、型付きイベント通信、プーリングをまとめて扱います。内部では DI に **VContainer**（`1.18.0`）、イベントに **R3**（`1.3.1`）を使い、導入すると自動で入ります。

> 名称の **SPEL** は 4 つの機能群（**S**copes / **P**refabs / **E**vents / **L**ifetimes）に由来します。コード上では **`using DIecast.Scopes;` / `DIecast.Prefabs;` / `DIecast.Events;` / `DIecast.Lifetimes;`** の 4 名前空間だけを使います。

---

## 10行で見る SPELs-DIecast

Prefab を「型付き引数を受け取る鋳型（**Mold**）」として登録し、`PooledFactory` から引数付きで貸し出す、最小の例です。

```csharp
using System;
using DIecast.Prefabs;
using UnityEngine;

public class NoticeSpawner : MonoBehaviour, ILifetimeSpawner
{
    [Mold("UI/Notice")] PooledFactory<Action<string>> noticePool;

    public void SpawnConfigure(SpawnerBuilder builder)
    {
        builder.Register().Inject(out noticePool, maxRetained: 32);
    }

    public void Show(string message) => noticePool.Spawn(message);
}
```

このコードでは、次のことが起きます。

| コード | 実行時に行われる処理 |
|---|---|
| `[Mold("UI/Notice")]` | Mold 配置フォルダ（既定 `Assets/DIecastMolds`）の `UI/Notice.prefab` を指します。Prefab とフィールドの対応は、Editor が事前に保存した情報から取り出されるので、実行時にフォルダを検索する処理はありません。 |
| `SpawnConfigure` | このスポナーが属するスコープの起動時に 1 回呼ばれます。`Inject(out noticePool, maxRetained: 32)` が、フィールドに `PooledFactory` を代入します。`32` は、使い終わって待機している個体を最大 32 個まで残す指定です。 |
| `noticePool.Spawn(message)` | 待機している個体があれば再利用し、無ければ新しく作ります。新規のときは、スコープ用の `GameObject` を作り、Mold を `Instantiate` し、DI コンテナを構築します。どちらの場合も、続けて `message`（`string`）を部品へ注入し、購読を登録してから表示します。 |
| 個体が `EndRequest` を送る | 購読が解除され、非表示になってプールへ戻ります。待機数が 32 に達していれば破棄されます。 |

Mold 側には、引数の型を宣言するスコープ型（`[MoldArgument(typeof(string))]` を付けた `LifetimeObject` 派生クラス）が必要です。その書き方は [Getting Started](/getting-started) で動かしながら説明します。

---

## 解決したい困りごとと対応機能

| Unity 開発で起きやすい困りごと | SPELs-DIecast のアプローチ |
|---|---|
| 同じ Prefab を複数出すと、個体同士でイベントや状態が混線する | **Scopes（`DIecast.Scopes`）**: 1 個体ごとに独立した DI スコープ（`LifetimeObject`）を持ち、親スコープの共通サービスも継承できる。別 `Canvas` へ移した UI も `LifetimeOwnership.Track` で破棄責任を追跡する。 |
| `Instantiate` 後の初期化メソッド呼び忘れ・引数型ミスが実行時まで分からない | **Prefabs（`DIecast.Prefabs`）**: `[Mold]` と `[MoldArgument]` で 0〜3 個の引数を宣言。デリゲート型はコンパイル時に、Prefab と引数の対応は Rebuild・Play 前・ビルド前に検査する。 |
| 使う Prefab を探して登録する手作業が増える | **Mold の自動収集（Editor）**: シーンに置いた Mold と `[Mold("...")]` で指定した Mold を、Editor が自動で集めて事前にシリアライズする。利用者は所定のフォルダに置くだけで、ビルドにも必要な Mold だけが入る。 |
| `Awake` / `OnEnable` / `Start` の順序依存や、プール返却時の購読解除漏れで状態が壊れる | **Events / Lifetimes（`DIecast.Events` / `DIecast.Lifetimes`）**: 7 段階の同期フェーズで初期化を揃え、再利用時は `GameObject` と固定 DI コンテナを保持したまま「1 回の貸出期間（`UsageLifetime`）」と引数だけを差し替える。 |

---

## 向くケース・向かないケース

- **向くケース**: 多様なオブジェクトの管理と、それらの相互作用を、イベントを使ったリアクティブなプログラミングで処理したい場合。同時に複数存在し、それぞれが内部に複数の部品・イベント・状態・寿命を持つオブジェクト（画面・ダイアログ・HUD・アクター・アイテム等）が当てはまります。
- **向かないケース**: 次のような場合は、導入の手間に見合う効果が出にくくなります。
  - 弾やパーティクルのような、数が非常に多く、1 個ずつが単純な軽量オブジェクト（Unity 標準の `UnityEngine.Pool.ObjectPool` で十分です）。
  - オブジェクト同士の相互作用がほとんど無い、小規模なプロジェクト（イベントで疎結合にする利点が出ません）。
  - Unity 6（`6000.3+`）を使えない、または Editor での事前生成の手順を取り入れられないプロジェクト。

導入するかどうかは、次の節の「利点」と「不利な点」を見て判断してください。既存のプロジェクトに入れる場合は、新しく作る画面や機能 1 つから試すこともできます。

---

## 依存性注入 × イベント駆動：SPELs-DIecast が目指すもの

SPELs-DIecast は、VContainer と R3 を使うこと自体が目的ではありません。**依存性注入とイベント駆動は、それぞれ単独だと弱点があり、組み合わせると互いの弱点を補う**ので、その相乗効果を Unity で使いやすくするための枠組みです。

| | 単独のときの弱点 | 組み合わせると |
|---|---|---|
| **依存性注入だけ** | 部品が、必要な相手の参照を注入されて直接呼び合う。相互作用が増えるほど、参照の網が複雑になる。 | 部品は相手を直接呼ばず、**イベントの出し入れだけ**を注入される。相手を知らなくてよい。 |
| **イベント駆動だけ** | 全体で 1 つのイベントの通り道（`static` の `Subject` など）を使うと、同じ Prefab を複数出したときに個体同士で反応が混ざる。購読の解除漏れも起きやすい。 | イベントの通り道が、**個体ごとの DI スコープに登録される**。個体の中だけでイベントが流れ、個体が終わると購読も自動で解除される。 |

たとえば、敵が 10 体いるゲームを考えます。各敵は「HP を持つ部品」「HP バーを表示する部品」「効果音を鳴らす部品」「スコアを加算する部品」を持ちます。

```csharp
// 敵 1 体のスコープに登録するイベント（Install の中で builder.RegisterEvent<DamagedEvent>() する）
public sealed record DamagedEvent(int Amount) : EventObject;

// 攻撃を受けたとき: イベントを送るだけ。HP バーや効果音の存在を知らない
void OnHit(int damage) => damaged.OnNext(new DamagedEvent(damage));

// HP バーの部品: 受け取って表示を更新する
damaged.Subscribe(e => hpBar.Decrease(e.Amount)).AddTo(context.Lifetime);

// 効果音の部品: 同じイベントを購読するだけ
damaged.Subscribe(_ => hitSound.Play()).AddTo(context.Lifetime);
```

- ある敵のダメージは、**その敵の HP バーと効果音にだけ**届きます。ほかの 9 体は反応しません。
- 「ダメージを受けたら画面を揺らす」を足すときは、購読する部品を 1 つ増やすだけです。攻撃を受ける側のコードは変わりません。
- 敵が倒されて終了すると、`AddTo` で登録した購読がすべて解除されます。プールで再利用されても、前の貸出の購読は残りません。

### 利点

1. **イベントが個体ごとに閉じる。** 同じ Prefab を何個出しても、個体同士で反応が混ざりません。
2. **部品同士が疎結合になる。** 部品はイベントの型だけを知っていればよく、購読する部品の追加・差し替えが、送る側のコードを変えずにできます。
3. **購読の寿命が自動で管理される。** `AddTo(context.Lifetime)` を付けるだけで、個体の終了時に解除されます。解除漏れや、プール再利用時の二重購読が起きにくくなります。
4. **Prefab を 1 つ作り、パラメータで多様なオブジェクトを作れる。** 見た目や数値だけが違うオブジェクトを、Prefab の複製なしに増やせます（[Core Concepts](/concepts) のボールの例）。
5. **初期化の順序がそろう。** 注入、表示の更新、購読の登録、表示を、全部品でフェーズごとに進めるので、`Awake` や `Start` の実行順に頼る必要がありません。
6. **生成の引数が型で守られる。** 引数の型の食い違いや、Prefab との対応の漏れを、Editor での検査と Play・ビルドの前のガードが止めます。
7. **親の共通サービスやイベントを子が使える。** 個体は階層になっていて、親のスコープに登録したものを、子が注入されて使えます。
8. **失敗の理由を探しやすい。** 例外と Console の警告には ID（`SPELS0007` など）が付き、[Error Reference](/errors) に原因と直し方があります。

### 不利な点

1. **覚えることが増える。** DI（VContainer）とイベント（R3）の基本に加えて、スコープ型・Mold・Factory・段階的なライフサイクルを学ぶ必要があります。
2. **決まった書き方が必要になる。** 部品が少ない小さなオブジェクトでは、スコープ型や Installer を書く手間のほうが大きくなります。
3. **処理の流れを追いにくくなる。** イベント駆動では、送る側から受ける側へ、関数の呼び出しをたどって移動できません。「このイベントを誰が購読しているか」を探す必要があります。
4. **1 個体を作るコストがかかる。** 個体ごとに DI コンテナを作るので、数の多い単純なオブジェクトには向きません。プールで 2 回目以降の生成は軽くなりますが、貸出のたびに使用開始の処理は走ります。
5. **Editor での事前生成の手順に従う必要がある。** Mold を決まったフォルダに置き、生成されるカタログをコミットするなどの手順があります。
6. **制約がある。** Mold の中に別の Mold を入れ子にできません。生成引数は 0〜3 個で、同じ型を 2 つ使えません。シーンに直接置ける Mold は、引数がシリアライズ可能なものだけです。
7. **依存パッケージの版に縛られる。** VContainer と R3 は、対応する版が決まっています。

::: info 計測による評価は今後追記します
処理時間や開発のしやすさを、具体的な数値で比べる評価は、現在実験中です。結果がまとまり次第、この節に追記します（[今後の予定](#roadmap)）。
:::

---

## 全体構造（Editor 事前生成 → 実行時 4 機能群）

```mermaid
flowchart TB
    Editor["Editor の自動処理\n(Mold の自動収集・事前シリアライズ・Play/Build 前の検査)"]
    Scopes["Scopes (DIecast.Scopes)\n個体ごとのDIスコープ・所有権追跡"]
    Prefabs["Prefabs (DIecast.Prefabs)\nMold・Factory / PooledFactory・シーン配置"]
    Events["Events (DIecast.Events)\nEventPort・EventExchanger・EventHub・Input連携"]
    Lifetimes["Lifetimes (DIecast.Lifetimes)\n7段階同期開始・購読の寿命・再利用プール"]

    Editor ==> Prefabs
    Prefabs --> Scopes
    Scopes --> Events
    Scopes --> Lifetimes
```

---

## 読む順番（導入から運用まで）

1. **[導入する — Getting Started](/getting-started)**: OpenUPM で導入し、最小サンプルを動かして Console に出力する。
2. **[仕組みを知る — Core Concepts](/concepts)**: `Mold` と通常 Prefab の使い分け（ボールの例）と、購読の寿命を押さえる。
3. **使いたい機能へ進む**:
   - **[Scopes & Ownership](/scopes)** — `Install` / `Register` の書き方、別 `Canvas` UI の追跡
   - **[Prefabs, Molds & Preview](/prefabs-and-molds)** — `Factory` / `PooledFactory` / シーン配置の選び方、`ViewBinding` プレビュー
   - **[Events & EventHub](/events)** — 単方向 `EventPort`・要求応答 `EventExchanger`・`[EventHub]`
   - **[Lifetimes & Pooling](/lifetimes-and-pooling)** — 7 段階同期開始・`1.1.0+` の `Awake` 位置・返却と親子プール契約
   - **[Input System Integration](/input-system)** — Action Map の共有／排他／優先順位と UI ゲート（任意連携・実験的）
4. **[エラーを直す — Diagnostics & Guards](/diagnostics)** / **[Error Reference（エラー解説）](/errors)**: Play 停止・ビルド中断・配置時エラーの症状別対処と、`1.1.2+` 例外 ID（`SPELS0001`〜）の逆引き。
5. **[API・移行を確認する — Public API & Migration](/api-and-changelog)**: 主要公開 API 一覧、Profiler マーカー、`1.0.0` 以降の版ごとの変更要点。`0.x` から更新する場合は [Legacy](/legacy) を見ます。

::: tip 独自の `.asmdef` を使う場合
`Assembly-CSharp` からは追加設定なしで利用できます。独自の `.asmdef` から参照する場合は、Assembly Definition References に `DIecast.Runtime`（Input System 連携を使う場合は `DIecast.Runtime.InputSystem` / `DIecast.Runtime.InputSystem.UI`）を追加してください。
:::

---

## 今後の予定 {#roadmap}

- **このサイトの位置づけ**: このリファレンスは、**SPELs-DIecast を初めて使う人間が読む**ことを前提にしています。導入、概念、使い方、困ったときの対処に絞って書きます。
- **AI 向けの資料**: AI に SPELs-DIecast の開発をすぐ始めさせたい人のために、コンテキストを多く読み込める AI が一度に読めば開発に取りかかれる、専用のサイトまたは Markdown を別に作る予定です。それまでは、暫定として [`llms-full.txt`](/llms-full.txt) を使えます。
- **評価の追記**: 処理時間や開発のしやすさを比べる実験の結果を、「利点・不利な点」の節に追記します。
- **英語版**: 全文の英訳を予定しています（現在は[入口のページ](/en/)のみ）。
