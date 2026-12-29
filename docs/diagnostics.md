---
title: Diagnostics & Guards（事前生成・静的検査・エラー対処）
description: 症状別のエラー対処、配置時検査、Prefab内Mold入れ子禁止、Play/Buildガード、エラーメッセージ逆引き一覧。
---

# Diagnostics & Guards（事前生成・静的検査・エラー対処）

SPELs-DIecast は、設定漏れや引数の型不一致を実行前に検出して Console やビルドエラーで停止します。

---

## 症状から引く（まずここを確認）

| いま起きている状況 | 最初に見る場所 |
|---|---|
| **シーンに Mold を置いたら Console に赤いエラーが出た** | [§3 シーン配置時の検査](#placed-mold-check) / [§5-C 配置 Mold エラー](#error-placed) |
| **Play ボタンを押したのに再生がキャンセルされた** | Console のエラーの ID（`SPELS…`）を [§5 エラー逆引き](#error-reference) と [Error Reference](/errors) で検索（`Reload Scene` 無効や引数未入力が多い） |
| **Player ビルドが中断された** | **SPELs-DIecast > Rebuild open scenes** でシーンを保存し直したうえで [§5-D ビルドエラー](#error-build) を確認 |
| **Prefab を保存したら入れ子エラーが出た** | [§2 Prefab 内での Mold 入れ子禁止](#nested-mold) |

---

## 1. いつ・どこで検査が走るか

検査は単一の直列フローではなく、以下の 4 つの契機でそれぞれ実行されます。

```mermaid
flowchart TB
    A["シーンに配置・編集後\n(最後の変更から 0.3秒以上静止後)\n非シリアライズ引数を Console 報告"]
    B["Prefab 保存・再コンパイル時\nMoldMetadata 自動更新・入れ子検査"]
    C["Play 開始直前\nReload Scene 確認 + Rebuild 自動実行\n(違反時は Play をキャンセル)"]
    D["Player ビルド時\n全対象シーン照合 + EventHub 検証 + link.xml\n(違反時はビルド中断)"]

    A -.-> C
    B --> C
    C --> D
```

| タイミング | 検査・生成される内容 | 違反時の挙動 |
|---|---|---|
| **シーン配置・階層変更・Undo/Redo・シーンを開いた時・コンパイル後** | 開いているシーンの配置 `Mold` に非シリアライズ型の `[MoldArgument]` や宣言不正がないか、**最後の変更から 0.3 秒以上の静止後**に検査（再生・コンパイル・ベイク中は待機）。 | `Debug.LogError` を出力（クリックで該当オブジェクトを選択。修正まで同一連投を抑止）。 |
| **Prefab 保存・移動・削除・再コンパイル時** | `PrefabRoot` 配下の `MoldMetadata` を更新し、入れ子 `Mold` 禁止・Factory 契約・`[MoldArgument]`・`ViewBinding` を検査。 | 例外を Console に出力。 |
| **手動メニュー（Rebuild open scenes）** | 全 `Mold` Prefab と開いている保存済みシーンの到達カタログ・`Scene Data` を再生成して保存。 | 例外で中断。 |
| **Play 開始直前** | `Disable Scene Reload` が有効でないか確認し、`Rebuild open scenes` 相当を自動実行。 | **Play 遷移を自動キャンセル**してエラー表示。 |
| **Player ビルド時** | ビルド対象シーンの全カタログ・配置 `Mold` 照合・`[EventHub]` 検証と IL2CPP 用 `link.xml` 生成を実行。 | **`BuildFailedException` でビルドを中断**。 |

::: tip カスタムビルドスクリプトを使う場合
`EditorBuildSettings.scenes` 以外のシーンを `BuildPipeline.BuildPlayer(BuildPlayerOptions)` で直接ビルドする場合は、直前に **`MoldAuthoring.PrepareBuild(options.scenes)`**（`1.5.0+`。それより前は `MoldBaker.PrepareBuild`）を呼び出してください。
:::

---

## 2. Prefab 内での `Mold` 入れ子禁止 {#nested-mold}

**`Mold`（`PrefabRoot` 配下の Prefab）の内部に、別の `Mold`（同じく `PrefabRoot` 配下を元アセットに持つ Prefab）を Prefab の入れ子（Nested Prefab）として配置すると、`BuildFailedException` で停止します。**

1つの `Mold` は「単一の `LifetimeObject` スコープ」の単位です。Prefab 内に別の `Mold` を入れ子にすると、子側のスコープや引数契約が構築されず親スコープへ平坦化されてしまうため禁止されています。

| 構成パターン | 判定 | 理由・代替手段 |
|---|---|---|
| `Mold` Prefab の中に **`PrefabRoot` 外の通常 Prefab**（共通ボタンや装飾パーツ等）を入れる | **許可** | 通常 Prefab は独自スコープを持たない部品階層として統合される。 |
| 通常 Prefab を仲介して、その内側に `PrefabRoot` 配下の `Mold` が入っている | **禁止（エラー）** | 中間 Prefab 経由でも元アセットが `PrefabRoot` 配下なら検出される。 |
| `Mold` ルート自身が別 `Mold` の **Prefab Variant** である | **許可** | ルート単体のスコープ派生として扱われる。 |
| **シーン階層上で**、配置した親 `Mold` の子に別の独立した `Mold` を置く | **許可** | シーン上で独立した親子 DI スコープとして起動する。 |

**修正方法**: 見た目・部品共有用のサブ Prefab であれば `.meta` ごと `PrefabRoot`（既定 `Assets/DIecastMolds`）の外へ移動してください。独立スコープを持たせたい場合は Prefab の入れ子から外し、シーン上で親子に並べるか親から `Factory` / `PooledFactory` で生成してください。

---

## 3. シーン配置時の非シリアライズ引数検査 {#placed-mold-check}

`Factory` / `PooledFactory` からコード経由で生成する `Mold` には、インターフェースや通常の C# `record`・クラスなど Unity Inspector がシリアライズできない型も `[MoldArgument]` に指定できます。こうした `Mold` は Inspector で引数を入力・保存できないためシーン直接配置には使えません。

- シーンへ配置・編集し、**最後の変更から 0.3 秒以上の静止後**（再生・コンパイル・ベイク中は待機）に自動で検査され、非シリアライズ引数が含まれていると Console にエラーが出ます。
- Console のエラー行をクリックすると該当オブジェクトが選択されます。`MoldMetadata` Inspector 側でも、シーンインスタンスにはエラー表示、Project の Prefab アセット側には「Factory 専用（シーン配置不可）」の案内が出ます。
- 「スコープ型未選択」「シリアライズ可能引数の未入力」といった作業途中の状態では配置時の Console エラーを出さず、Play / ビルド前ガードで検査します。

---

## 4. Editor メニュー・Project Settings 一覧

| メニュー / 設定パス | 役割 |
|---|---|
| **SPELs-DIecast > Rebuild open scenes** | 全 `Mold` Prefab と、現在開いている保存済みシーンの `PrefabCatalog`・`MoldSceneBootstrap` を一括再生成して保存する（Edit モード専用）。 |
| **SPELs-DIecast > Validate Molds**（`1.2.0+`） | 全 `Mold` とビルドに入るシーンを、何も変えずに検査する。参照先が消えた欄（[`SPELS0112`](/errors#spels0112)）や登録済みの型の誤りを出す。 |
| **SPELs-DIecast > Export AI description / Export AI docs**（`1.2.0+`、`ai.enabled` のときだけ） | `Mold` とシーンの内容、同梱文書と AI エージェント向けの雛形を書き出す。使い方は [AI Tools](/ai-tools)。 |
| **SPELs-DIecast > Mold catalog** | `MoldCatalogWindow` を開く。全 `Mold` の一覧と状態、作成・検査・再生成・スクリプトの生成、各シーンのカタログ、Play 中のスコープの木とプールの数（`1.4.0+`）を確認できる。 |
| **SPELs-DIecast > Use the root as the scope in all Molds**（`1.4.0+`） | 全 `Mold` の [Use root as scope](/prefabs-and-molds#root-scope) を on にする。 |
| **Assets > Create > SPELs-DIecast > Mold**（`1.4.0+`） | 空の `Mold` を作る。 |
| **SPELs-DIecast > Preview > Show placed Molds in open scenes** | 開いているシーンに配置された有効な全 `Mold` に対し、保存されない一時プレビュー複製を一括重畳する。 |
| **SPELs-DIecast > Preview > Hide all previews** | 表示中のすべてのプレビュー複製を破棄し、元の表示へ戻す。 |
| **Assets > SPELs-DIecast > Generate Input Events** | 選択中の `.inputactions` アセットからイベント `record`・Bridge・スコープ型を生成する（`DIECAST_INPUT_SYSTEM` 有効時のみ）。 |
| **Create > SPELs-DIecast > Input Map Priority** | Action Map の優先順位リスト（`InputMapPriority` アセット）を新規作成する（`DIECAST_INPUT_SYSTEM` 有効時のみ）。 |
| **Edit > Project Settings > SPELs-DIecast** | `Mold` 配置フォルダ（`prefabRoot`、既定 `Assets/DIecastMolds`）の変更・フォルダ作成確認、生成先（`generatedRoot`、`1.2.0+`。既定 `Assets/SPELs-DIecast/Generated`。変えると既存のカタログを GUID を保って移す）の変更、AI 向け出力の設定を行う。`1.4.0+` では、生成するスクリプトの置き場所と名前空間の既定、Mold の一覧を `<!-- spels:begin -->` と `<!-- spels:end -->` の間に書き込む **Context file**（`AGENTS.md` など）も指定する。 |

### 画面なしの実行（`1.2.0+`） {#headless}

```
Unity -batchmode -nographics -projectPath . -executeMethod DIecast.Editor.MoldBatch.Validate -spelsReport Logs/spels.json
```

`MoldBatch.Rebuild` は全 `Mold` とビルドに入るシーンの事前生成、`Validate` は検査（`-spelsReport` で JSON を出す）、`Export` は AI 向け出力です。終了コードは 0（成功）・2（検査で誤り）・3（例外）。自分で終了するので `-quit` は付けません。JSON の各指摘には、`id`、`next`（次にすること）、`url` があります。検査は、`Register` に書き忘れた部品を静的には見つけません。

---

## 5. エラーメッセージと対処法リファレンス {#error-reference}

例外と Console の警告・エラーは、**英語のメッセージ**に `SPELS0007` のような **ID** と解説ページの URL が付いて出ます（1.1.2 から。文章は英語だけ）。ID ごとの発生条件・原因・直し方・よくある例は、**[Error Reference（エラー解説）](/errors)** にあります。Console の ID を検索すれば、そのまま該当の解説に着きます。以下は、状況ごとの入口です。

::: tip 1.1.1 以前のメッセージ（日本語）から来た場合
旧版の日本語の文章は、次の対応で ID に置き換わりました。語句で `Contains` していたテストやログの監視は、ID（例: `SPELS0058`）で調べる形に直してください。
:::

### A. Spawner・`Factory`・`[Mold]` 宣言に関するエラー

- [`SPELS0059`](/errors#spels0059) `[Mold]` が Factory 以外のフィールドに付いている
- [`SPELS0062`](/errors#spels0062) Factory フィールドに `[Mold]` が無い
- [`SPELS0060`](/errors#spels0060) 所有コンポーネントに `ILifetimeSpawner` が無い
- [`SPELS0061`](/errors#spels0061) Factory が `static` / `readonly`
- [`SPELS0063`](/errors#spels0063) Factory の型が未対応
- [`SPELS0064`](/errors#spels0064) Factory の型引数が `Action` / `Func`（引数0〜3個）でない
- [`SPELS0033`](/errors#spels0033) 同じ型の引数が複数ある
- [`SPELS0032`](/errors#spels0032) SPELs-DIecast 管理用の型を引数にした
- [`SPELS0065`](/errors#spels0065) 基底クラスの Factory フィールドを同名で隠蔽
- [`SPELS0041`](/errors#spels0041) Mold パスの形式（拡張子・先頭の `/` など）
- [`SPELS0066`](/errors#spels0066) パスに対応する Prefab が無い
- [`SPELS0004`](/errors#spels0004) スコープ型が未設定
- [`SPELS0005`](/errors#spels0005) スコープ型が見つからない（改名・削除）
- [`SPELS0006`](/errors#spels0006) スコープ型が生成できない型
- [`SPELS0067`](/errors#spels0067) `[MoldArgument]` と Factory 引数が一致しない
- [`SPELS0007`](/errors#spels0007) 同じ型の Factory が複数あり、`Inject` で指定していない

### B. `Mold` Prefab 構造・View に関するエラー

- [`SPELS0071`](/errors#spels0071) Mold の中に別の Mold が Prefab の入れ子で入っている
- [`SPELS0072`](/errors#spels0072) Mold 内に `LifetimeObject` を直接置いた
- [`SPELS0027`](/errors#spels0027) `IViewBindable` と `IViewUpdatable` を同時に実装
- [`SPELS0090`](/errors#spels0090) `ViewBinding` の入力型が Inspector でシリアライズできない
- [`SPELS0068`](/errors#spels0068) 大文字小文字だけ違う Mold パス
- [`SPELS0070`](/errors#spels0070) Missing Script がある

### C. シーン直接配置 `Mold` に関するエラー {#error-placed}

- [`SPELS0058`](/errors#spels0058) 非シリアライズ引数の Mold をシーンに置いた
- [`SPELS0010`](/errors#spels0010) 置いた Mold の元 Prefab に `MoldMetadata` が無い
- [`SPELS0012`](/errors#spels0012) 置いた Mold の引数が未入力
- [`SPELS0011`](/errors#spels0011) 置いた Mold の引数スロットが宣言と合わない
- [`SPELS0075`](/errors#spels0075) 置いた Mold に、シーン側で部品を追加した

### D. Play Mode・Player ビルド・全体設定に関するエラー {#error-build}

- [`SPELS0081`](/errors#spels0081) Reload Scene が無効
- [`SPELS0098`](/errors#spels0098) VContainer の診断が on のまま、Development Build でない Player をビルドした（警告）
- [`SPELS0069`](/errors#spels0069) `VContainerSettings` に SPELs の Root が設定されている
- [`SPELS0074`](/errors#spels0074) シーンが未保存
- [`SPELS0080`](/errors#spels0080) シーンとカタログが一致しない
- [`SPELS0001`](/errors#spels0001) Mold の事前生成情報が無い・古い
- [`SPELS0079`](/errors#spels0079) `MoldAuthoring.PrepareBuild` を呼んでいない（自前のビルド）
- [`SPELS0076`](/errors#spels0076) ビルド中のシーン階層が保存と違う
- [`SPELS0082`](/errors#spels0082) `[EventHub]` の保持設定を生成できない（`SPELS0048`〜`SPELS0055` を参照）
