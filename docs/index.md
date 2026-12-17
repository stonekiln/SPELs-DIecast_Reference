---
title: Overview（概要・全体像）
description: SPELs-DIecast (com.stonekiln.spels-diecast 1.1+) の概要、最小コード例、向くケース・向かないケース、4機能群とドキュメント案内。
---

# SPELs-DIecast リファレンス

**SPELs-DIecast**（`com.stonekiln.spels-diecast`、`1.1+`、MIT License）は、**Unity 6（`6000.3+`）** 上で **VContainer（`1.18.0`）** と **R3（`1.3.1`）** を使い、**Prefab 単位の DI スコープ・引数付き生成・型付きイベント通信・プーリング** をまとめて扱うためのフレームワークです。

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
| 個体生成のたびに `GetComponentsInChildren` で部品探索する負荷を抑えたい | **Editor 事前生成（`MoldBaker`）**: Prefab 内の部品一覧と Factory 対応付けを Editor 時に事前保存し、実行時は個体ごとの階層再走査を行わず保存済み配列から部品を引く（※型名解決や `[EventHub]` 初回解析・DI 構築は実行時に行われる）。 |
| `Awake` / `OnEnable` / `Start` の順序依存や、プール返却時の購読解除漏れで状態が壊れる | **Events / Lifetimes（`DIecast.Events` / `DIecast.Lifetimes`）**: 7 段階の同期フェーズで初期化を揃え、再利用時は `GameObject` と固定 DI コンテナを保持したまま「1 回の貸出期間（`UsageLifetime`）」と引数だけを差し替える。 |

---

## 向くケース・向かないケース

- **向くケース**: 多様なオブジェクトの管理と、それらの相互作用を、イベントを使ったリアクティブなプログラミングで処理したい場合。同時に複数存在し、それぞれが内部に複数の部品・イベント・状態・寿命を持つオブジェクト（画面・ダイアログ・HUD・アクター・アイテム等）が当てはまります。
- **向かないケース**: 単純なパーティクルや弾丸 1 部品だけの軽量オブジェクト（標準の `UnityEngine.Pool.ObjectPool` で十分）、または VContainer / R3 を使わない構成。

---

## 全体構造（Editor 事前生成 → 実行時 4 機能群）

```mermaid
flowchart TB
    Editor["Editor 事前生成・静的検査\n(MoldBaker / PlacedMoldChecker / Play・Buildガード)"]
    Scopes["Scopes (DIecast.Scopes)\n個体ごとのDIスコープ・所有権追跡"]
    Prefabs["Prefabs (DIecast.Prefabs)\nMold・Factory / PooledFactory・シーン配置"]
    Events["Events (DIecast.Events)\nEventPort・EventExchanger・EventHub・Input連携"]
    Lifetimes["Lifetimes (DIecast.Lifetimes)\n7段階同期開始・UsageLifetime・再利用プール"]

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
