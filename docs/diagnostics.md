---
title: Diagnostics & Guards（事前生成・静的検査・エラー対処）
description: 症状別のエラー対処、PlacedMoldChecker（配置時検査）、Prefab内Mold入れ子禁止、Play/Buildガード、エラーメッセージ逆引き一覧。
---

# Diagnostics & Guards（事前生成・静的検査・エラー対処）

SPELs-DIecast は、設定漏れや引数の型不一致を実行前に検出して Console やビルドエラーで停止します。

---

## 症状から引く（まずここを確認）

| いま起きている状況 | 最初に見る場所 |
|---|---|
| **シーンに Mold を置いたら Console に赤いエラーが出た** | [§3 シーン配置時の検査](#placed-mold-check) / [§5-C 配置 Mold エラー](#error-placed) |
| **Play ボタンを押したのに再生がキャンセルされた** | Console のエラー文を [§5 エラー逆引き](#error-reference) で検索（`Reload Scene` 無効や引数未入力が多い） |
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
`EditorBuildSettings.scenes` 以外のシーンを `BuildPipeline.BuildPlayer(BuildPlayerOptions)` で直接ビルドする場合は、直前に **`MoldBaker.PrepareBuild(options.scenes)`** を呼び出してください。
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
| **SPELs-DIecast > Mold catalog** | `PrefabRoot` 配下の全 `Mold` 一覧と、`Assets/SPELs-DIecast/Generated` 内の各シーンカタログ・依存元（`<Source> → <Member>`）を確認できる `MoldCatalogWindow` を開く。 |
| **SPELs-DIecast > Preview > Show placed Molds in open scenes** | 開いているシーンに配置された有効な全 `Mold` に対し、保存されない一時プレビュー複製を一括重畳する。 |
| **SPELs-DIecast > Preview > Hide all previews** | 表示中のすべてのプレビュー複製を破棄し、元の表示へ戻す。 |
| **Assets > SPELs-DIecast > Generate Input Events** | 選択中の `.inputactions` アセットからイベント `record`・Bridge・スコープ型を生成する（`DIECAST_INPUT_SYSTEM` 有効時のみ）。 |
| **Create > SPELs-DIecast > Input Map Priority** | Action Map の優先順位リスト（`InputMapPriority` アセット）を新規作成する（`DIECAST_INPUT_SYSTEM` 有効時のみ）。 |
| **Edit > Project Settings > SPELs-DIecast** | `Mold` 配置フォルダ（`prefabRoot`、既定 `Assets/DIecastMolds`）の変更・フォルダ作成確認、および固定生成先（`Assets/SPELs-DIecast/Generated`）の確認を行う。 |

---

## 5. エラーメッセージと対処法リファレンス {#error-reference}

### A. Spawner・`Factory`・`[Mold]` 宣言に関するエラー

| 主なエラーメッセージ（要旨） | 原因 | 対処法 |
|---|---|---|
| `所有コンポーネントにILifetimeSpawnerが必要です` | `Factory` / `PooledFactory` または `[Mold]` フィールドを持つ `MonoBehaviour` が `ILifetimeSpawner` を実装していない。 | クラス宣言に `: ILifetimeSpawner` を追加し、`SpawnConfigure(SpawnerBuilder)` で `Inject` してください。 |
| `Mold属性がありません` / `Mold属性は対応するFactoryフィールドに付けてください` | Factory フィールドに `[Mold("...")]` が無いか、Factory 以外のフィールドに `[Mold]` が付いている。 | すべての `Factory<TDelegate>` / `PooledFactory<TDelegate>` フィールドに `[Mold("論理パス")]` を付与してください。 |
| `Factoryは書き込み可能なインスタンスフィールドにしてください` | Factory フィールドに `readonly` や `static` が付いている。 | `static` / `readonly` 修飾子を外してください。 |
| `未対応のFactory型です` / `Factory の型引数は Action か Func（引数0〜3個）にしてください` | 旧版の型、4引数以上のデリゲート、または独自 `delegate` 型を指定している。 | `Factory<TDelegate>` または `PooledFactory<TDelegate>` に、`Action` / `Action<T1..T3>` / `Func<TResult>` / `Func<T1..T3, TResult>` を指定してください。 |
| `同じ型の引数は複数指定できません。意味ごとの型で包んでください` | `Action<int, int>` のように同一型が複数並んでいる（または `[MoldArgument]` に同一型が重複している）。 | 各引数を意味ごとの `record` や `readonly struct` に包んで型を区別するか、1つのパラメータ型にまとめてください。 |
| `基底クラスのFactoryフィールドを同名で隠蔽できません` | 継承元と派生クラスで同名の Factory フィールドを宣言している。 | フィールド名が継承階層内で一意になるよう改名してください。 |
| `Moldパスは拡張子なしの相対パスにしてください` / `対応するPrefabがありません` | `[Mold]` パスに先頭 `/` や `.prefab` が付いているか、`PrefabRoot` 配下に該当 Prefab が存在しない。 | `[Mold("Sample/Item")]` のように拡張子なし相対パスで記述し、`<PrefabRoot>/Sample/Item.prefab`（大文字・小文字一致）を配置してください。 |
| `Factory が参照する Mold <path> のスコープ型が未設定です` | 参照先 `Mold` Prefab の `MoldMetadata` でスコープ型が選ばれていない。 | 該当 Prefab を開き、ルートの `MoldMetadata` で `LifetimeObject` 派生クラスを選択して保存してください。 |
| `Mold <path> の [MoldArgument] と Factory 引数が一致しません` | スコープ型の `[MoldArgument]` 型集合と Factory デリゲートの入力引数型集合に過不足がある。 | スコープ型の `[MoldArgument(typeof(T))]` と Factory の引数型（`Func` の戻り値型を除く）を一致させてください。 |

### B. `Mold` Prefab 構造・View に関するエラー

| 主なエラーメッセージ（要旨） | 原因 | 対処法 |
|---|---|---|
| `Mold の中に別の Mold（...）が Prefab の入れ子として入っています` | `Mold` Prefab（または配置 `Mold`）の内部に `PrefabRoot` 配下の別 Prefab が入れ子になっている（`0.6.0`）。 | 見た目共有用のサブ Prefab なら `.meta` ごと `PrefabRoot` 外へ移動し、独立スコープならシーン上で配置するか `Factory` で生成してください。 |
| `Mold内にLifetimeObjectを直接配置しないでください` | `Mold` Prefab の GameObject に `LifetimeObject` 派生コンポーネントを手動アタッチしている。 | コンポーネントを削除し、`MoldMetadata` の **スコープ型** プルダウンから選択してください。 |
| `IViewBindable と IViewUpdatable を同時に実装できません` | 同一 `MonoBehaviour` が両方の View インターフェースを実装している。 | `IViewBindable`（プレビュー対応）か `IViewUpdatable` のどちらか一方のみを実装してください。 |
| `<Type>.<Input> の型 ... は Unity の Inspector でシリアライズできません` | `IViewBindable` の `ViewBinding.Of` の `source` 戻り値型が Unity 非シリアライズ型になっている。 | `[Serializable]` 構造体・プリミティブ・`string`・`UnityEngine.Object` 等のシリアライズ可能な型を返すか、`IViewUpdatable` を使用してください。 |
| `大小文字だけ異なるMoldパスがあります` | `PrefabRoot` 内に大文字・小文字だけが異なる同名パスが存在する。 | OS 間の差異を防ぐため、一意なファイル・フォルダ名に整理してください。 |
| `Missing ScriptがあるためMoldを生成できません` | Prefab またはシーン内に参照切れの `MonoBehaviour`（Missing Script）が残っている。 | Missing Script を削除または修復してください。 |

### C. シーン直接配置 `Mold` に関するエラー {#error-placed}

| 主なエラーメッセージ（要旨） | 原因 | 対処法 |
|---|---|---|
| `引数 <Type> は Unity でシリアライズできないので、この Mold はシーンに置けません` | 非シリアライズ型の `[MoldArgument]` を持つ Factory 専用 `Mold` をシーンに配置した（配置時検査 / 再生・ビルド検査）。 | シーンから削除して `Factory` / `PooledFactory` で生成するか、引数を `[Serializable]` 型に変更してください。 |
| `配置した Mold のスコープ型が未設定です` | 配置元 Prefab の `MoldMetadata` でスコープ型が未選択。 | 元の Prefab アセット側でスコープ型を選択してください。 |
| `配置した Mold の引数 <Type> が未入力です` | シーン上の配置 `Mold` の `MoldMetadata` 引数スロットに未入力項目がある。 | シーン上の配置 `Mold` を選択して全スロットに値を入力（`0` や `false` の場合は左チェックをオン）し、シーンを保存してください。 |
| `配置した Mold の部品は元の Prefab に追加してください` | シーン上の配置 `Mold` インスタンスに対してシーンオーバーライドで `MonoBehaviour` を追加した。 | 追加したコンポーネントを元の `Mold` Prefab アセット側へ適用（Apply）または移動してください。 |

### D. Play Mode・Player ビルド・全体設定に関するエラー {#error-build}

| 主なエラーメッセージ（要旨） | 原因 | 対処法 |
|---|---|---|
| `SPELs-DIecastの起動にはReload Sceneが必要です` | **Enter Play Mode Settings** で `Reload Scene` が無効（`Disable Scene Reload`）になっている。 | **Edit > Project Settings > Editor** で `Reload Scene` を有効にしてください。 |
| `VContainerSettingsのRootLifetimeScopeにSPELs-DIecastのRootLifetimeScopeが設定されています` | `VContainerSettings` アセットに SPELs の `RootLifetimeScope` が手動設定されている。 | `VContainerSettings` の `Root Lifetime Scope` 欄から SPELs の `RootLifetimeScope` を外してください。 |
| `SPELs-DIecastを使うシーンを先に保存してください` | 未保存の新規シーン（Untitled）に配置 `Mold` や `ILifetimeSpawner` を置いたままベイク・再生した。 | シーンを `.unity` ファイルとして保存してから再生してください。 |
| `シーンとカタログが一致しません` / `Mold の事前生成情報を Editor で再生成してください` | シーン変更後やバージョン更新後にカタログ・メタデータが古いままビルドされた。 | 対象シーンを開いて **SPELs-DIecast > Rebuild open scenes** を実行し、シーンとアセットを保存してください。 |
| `EventHubの保持設定を生成できません: ...` | `[EventHub]` クラスに引数2個未満、非 `EventPort`/非 Hub 型の混入、循環依存、寿命衝突などの契約違反がある。 | エラー末尾の詳細に従い、該当 `[EventHub]` 型のコンストラクタ引数と `Lifetime` 設定を修正してください。 |
