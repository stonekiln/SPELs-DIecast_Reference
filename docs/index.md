---
title: Overview（概要・全体像）
description: SPELs-DIecast (com.stonekiln.spels-diecast 1.1+) の概要、最小コード例、向くケース・向かないケース、4機能群とドキュメント案内。
---

# SPELs-DIecast リファレンス

**SPELs-DIecast**（`com.stonekiln.spels-diecast`、`1.1+`、MIT License）は、**Unity 6（`6000.3+`）** 上で **VContainer（`1.18.0`）** と **R3（`1.3.1`）** を使い、**Prefab 単位の DI スコープ・引数付き生成・型付きイベント通信・プーリング** をまとめて扱うためのフレームワークです。

> 名称の **SPEL** は 4 つの機能群（**S**copes / **P**refabs / **E**vents / **L**ifetimes）に由来します。コード上では **`using DIecast.Scopes;` / `DIecast.Prefabs;` / `DIecast.Events;` / `DIecast.Lifetimes;`** の 4 名前空間だけを使います。

---

## 10行で見る SPELs-DIecast

Prefab を「型付き引数を受け取る鋳型（**Mold**）」として事前登録し、`PooledFactory` から引数付きで貸し出します。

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

生成された個体（`Mold` から作った 1 つのインスタンス）は自分専用の DI スコープとイベント通信路を持ち、終了要求（`hub.End.OnNext(new EndRequest())`）で購読解除・後始末・非表示化を行ってプールへ戻ります。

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

- **向くケース**: 複数インスタンスが同時に存在し、内部に複数のコンポーネント・イベント・UI・プーリングを持つオブジェクト（画面・ダイアログ・HUD・アクター・アイテム等）を VContainer + R3 で整理したいプロジェクト。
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
2. **[仕組みを知る — Core Concepts](/concepts)**: `Mold` と通常 Prefab の違い、`LifetimeObject` と `UsageLifetime` の寿命境界を押さえる。
3. **使いたい機能へ進む**:
   - **[Scopes & Ownership](/scopes)** — `Install` / `Register` の書き方、別 `Canvas` UI の追跡
   - **[Prefabs, Molds & Preview](/prefabs-and-molds)** — `Factory` / `PooledFactory` / シーン配置の選び方、`ViewBinding` プレビュー
   - **[Events & EventHub](/events)** — 単方向 `EventPort`・要求応答 `EventExchanger`・`[EventHub]`
   - **[Lifetimes & Pooling](/lifetimes-and-pooling)** — 7 段階同期開始・`1.1.0+` の `Awake` 位置・返却と親子プール契約
   - **[Input System Integration](/input-system)** — Action Map の共有／排他／優先順位と UI ゲート（任意連携・実験的）
4. **[エラーを直す — Diagnostics & Guards](/diagnostics)** / **[Error Reference（エラー解説）](/errors)**: Play 停止・ビルド中断・配置時エラーの症状別対処と、`1.1.2+` 例外 ID（`SPELS0001`〜）の逆引き。
5. **[API・移行を確認する — Public API & Migration](/api-and-changelog)**: 主要公開 API 一覧、Profiler マーカー、`0.4.x` からの移行・バージョン別変更要点。

::: tip 独自の `.asmdef` を使う場合
`Assembly-CSharp` からは追加設定なしで利用できます。独自の `.asmdef` から参照する場合は、Assembly Definition References に `DIecast.Runtime`（Input System 連携を使う場合は `DIecast.Runtime.InputSystem` / `DIecast.Runtime.InputSystem.UI`）を追加してください。
:::
