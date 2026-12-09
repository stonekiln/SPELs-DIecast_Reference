---
title: Diagnostics & Guards（事前生成・静的検査・エラー対処）
description: MoldBaker、Prefab内Mold入れ子禁止（0.6.0）、PlacedMoldChecker（0.6.1）、MoldPlayGuard / MoldBuildGuard、エラーメッセージと対処法一覧。
---

# Diagnostics & Guards（事前生成・静的検査・エラー対処）

SPELs-DIecast は「実行時に初めて気づく設定漏れや型不一致をゼロにする」ことを目標に、**シーンへのオブジェクト配置時点・アセットインポート時点・再生開始直前・Player ビルド時** の多段ガードによって契約違反を静的に検出し、具体的な修正箇所を報告して停止します。

---

## 1. 多段検証パイプラインの全体像

```mermaid
flowchart LR
    S1["1. シーン配置・編集時 (0.3s)\nPlacedMoldChecker (0.6.1)\n非シリアライズ引数即時エラー"] --> S2["2. Prefab保存・再コンパイル時\nMoldAssetPostprocessor\nMoldBaker.RefreshPrefabs()"]
    S2 --> S3["3. 手動再生成メニュー\nSPELs-DIecast >\nRebuild open scenes"]
    S3 --> S4["4. Play Mode 開始直前\nMoldPlayGuard\nReload Scene検査 + 全検証"]
    S4 --> S5["5. Player ビルド時\nMoldBuildGuard → LifetimeSceneProcessor\n→ EventHubLinkerProcessor (link.xml)"]
```

| 実行タイミング | 担当クラス | 検査・生成される内容 | 違反検出時の挙動 |
|---|---|---|---|
| **シーン配置・階層変更・Undo/Redo・シーンを開いた時・コンパイル後** | `PlacedMoldChecker`（`0.6.1`〜） | 開いているシーンに配置された `Mold` が非シリアライズ型の `[MoldArgument]` を持っていないか（または宣言不正がないか）を `0.3秒` デバウンスで即時確認。 | `Debug.LogError` を出力（クリックで該当オブジェクトを選択。修正後に再発するまで同一メッセージの連投を抑止）。 |
| **Prefab インポート/移動/削除・スクリプト再コンパイル後** | `MoldAssetPostprocessor` → `MoldBaker.RefreshPrefabs()` | `PrefabRoot` 配下の全 `Mold` へ `MoldMetadata` を付与・更新し、入れ子 `Mold` 禁止・Factory 型契約・`[MoldArgument]`・`ViewBinding` 入力スロットをベイク。 | 例外を捕捉して Console に出力。 |
| **手動メニュー実行** | `MoldBaker.RebuildOpenScenes()` | 全 `Mold` Prefab のベイクに加え、開いている保存済みシーンの到達カタログ（`Catalog_<SceneGUID>.asset`）と `[SPELs-DIecast] Scene Data` を再生成して保存。 | `BuildFailedException` / `InvalidOperationException` を送出。 |
| **Play Mode 開始直前（`ExitingEditMode`）** | `MoldPlayGuard` | `Disable Scene Reload` が有効でないか確認したうえで `RebuildOpenScenes()` を自動実行。 | **Play Mode への遷移を自動キャンセル**（`EditorApplication.isPlaying = false`）し、エラーを Console に表示。 |
| **Player ビルド開始時・各シーン処理時・UnityLinker 時** | `MoldBuildGuard` / `LifetimeSceneProcessor` / `EventHubLinkerProcessor` | 有効なビルド対象シーンの全カタログ検証、保存済みシーンとの配置 `Mold` 照合・スタンプ（`EditorOnly` 除外）、全 `[EventHub]` 型検証と IL2CPP 用 `link.xml` 自動出力。 | `BuildFailedException` で **Player ビルドを即座に中断**。 |

::: tip カスタムビルドスクリプトを使う場合の注意
`EditorBuildSettings.scenes` に登録・有効化されていないシーンリストを独自の `BuildPipeline.BuildPlayer(BuildPlayerOptions)` スクリプトから直接ビルドする場合は、`BuildPlayer` を呼ぶ直前に **`MoldBaker.PrepareBuild(options.scenes)`** を呼び出してください。
:::

---

## 2. Prefab 内での `Mold` 入れ子禁止（`0.6.0`）

`0.6.0` より、**`Mold`（`PrefabRoot` 配下の Prefab）の内部に、別の `Mold`（同じく `PrefabRoot` 配下を元アセットに持つ Prefab）を Prefab の入れ子（Nested Prefab）として配置すると、`MoldBaker` が `BuildFailedException` で停止します。**

### 禁止される理由

1つの `Mold` は「単一の `LifetimeObject` スコープ」を表す単位です。Prefab の内部に別の `Mold` を入れ子にしてしまうと、子の `Mold` 内の部品が親スコープの部品として平坦化されてしまい、子自身のスコープや引数契約が構築されないまま静かに誤動作する原因になるためです。

### 許可される構成と禁止される構成の境界

| 構成パターン | 判定 | 理由・代替手段 |
|---|---|---|
| `Mold` Prefab の中に **`PrefabRoot` の外にある通常 Prefab**（共通ボタンや装飾パーツ等）を入れ子にする | **許可** | 通常 Prefab は独自のスコープを持たない単なる部品階層として親 `Mold` に統合されるため問題ありません。 |
| 通常 Prefab を仲介して、そのさらに内側に `PrefabRoot` 配下の `Mold` が入っている | **禁止（エラー）** | 中間 Prefab を経由していても元アセットが `PrefabRoot` 配下であれば検出されます。 |
| `Mold` のルート自身が、別の `Mold` の **Prefab Variant** である | **許可** | ルート単体のスコープ派生として正当に扱われます。 |
| **シーン階層上で**、配置した親 `Mold` の子階層に別の独立した `Mold` を配置する | **許可** | シーン上ではそれぞれ独立した親子 DI スコープとして正式に起動します。 |

**修正方法**: 単なる見た目・部品共有用のサブ Prefab であれば `.meta` ごと `PrefabRoot`（既定 `Assets/DIecastMolds`）の外の通常フォルダへ移動してください。独立した DI スコープを持たせたい個体であれば、Prefab の入れ子から外し、シーン上で親子として並べるか親の `ILifetimeSpawner` から `Factory` / `PooledFactory` で生成してください。

---

## 3. シーン配置時点の非シリアライズ引数即時検査（`0.6.1` `PlacedMoldChecker`）

`Factory` / `PooledFactory` からコード経由で生成する `Mold` には、インターフェースや通常の C# `record`・クラスなど Unity Inspector がシリアライズできない型も `[MoldArgument]` に指定できます。しかし、そうした `Mold` をシーンへ直接ドラッグ＆ドロップして配置しても、Inspector 上で引数を入力・保存できないため起動できません。

`0.6.1` で追加された **`PlacedMoldChecker`** により、Play ボタンやビルドを押すまで待つことなく、**シーンに置いたその瞬間（`0.3秒` 以内）に Console へエラーが出力** されます。

- Console のエラー行をクリックすると、シーン内の該当する配置 `Mold` オブジェクトが直接選択されます。
- `MoldMetadata` の Inspector 上でも、**シーンに置かれたインスタンス側にはエラー表示**、**Project ウィンドウの Prefab アセット側には「Factory 専用（シーンには配置不可）」の情報案内** が表示されます。
- なお、「スコープ型がまだ未選択」「シリアライズ可能な引数スロットがまだ未入力」といった配置直後の作業途中の状態については、作業を邪魔しないよう配置時点では Console エラーを出さず、Inspector 上の案内と再生・ビルド前ガードで検査します。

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

## 5. エラーメッセージと対処法リファレンス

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

### C. シーン直接配置 `Mold` に関するエラー

| 主なエラーメッセージ（要旨） | 原因 | 対処法 |
|---|---|---|
| `引数 <Type> は Unity でシリアライズできないので、この Mold はシーンに置けません` | 非シリアライズ型の `[MoldArgument]` を持つ Factory 専用 `Mold` をシーンに配置した（`0.6.1` 即時検査 / 再生・ビルド検査）。 | シーンから削除して `Factory` / `PooledFactory` で生成するか、引数を `[Serializable]` 型に変更してください。 |
| `配置した Mold のスコープ型が未設定です` | 配置元 Prefab の `MoldMetadata` でスコープ型が未選択。 | 元の Prefab アセット側でスコープ型を選択してください。 |
| `配置した Mold の引数 <Type> が未入力です` | シーン上の配置 `Mold` の `MoldMetadata` 引数スロットに未入力項目がある。 | シーン上の配置 `Mold` を選択して全スロットに値を入力（`0` や `false` の場合は左チェックをオン）し、シーンを保存してください。 |
| `配置した Mold の部品は元の Prefab に追加してください` | シーン上の配置 `Mold` インスタンスに対してシーンオーバーライドで `MonoBehaviour` を追加した。 | 追加したコンポーネントを元の `Mold` Prefab アセット側へ適用（Apply）または移動してください。 |

### D. Play Mode・Player ビルド・全体設定に関するエラー

| 主なエラーメッセージ（要旨） | 原因 | 対処法 |
|---|---|---|
| `SPELs-DIecastの起動にはReload Sceneが必要です` | **Enter Play Mode Settings** で `Reload Scene` が無効（`Disable Scene Reload`）になっている。 | **Edit > Project Settings > Editor** で `Reload Scene` を有効にしてください。 |
| `VContainerSettingsのRootLifetimeScopeにSPELs-DIecastのRootLifetimeScopeが設定されています` | `VContainerSettings` アセットに `RootLifetimeScope` が手動設定されている。 | `VContainerSettings` の `Root Lifetime Scope` を `None`（空欄）に戻してください。 |
| `SPELs-DIecastを使うシーンを先に保存してください` | 未保存の新規シーン（Untitled）に配置 `Mold` や `ILifetimeSpawner` を置いたままベイク・再生した。 | シーンを `.unity` ファイルとして保存してから再生してください。 |
| `シーンとカタログが一致しません` / `Mold の事前生成情報を Editor で再生成してください` | シーン変更後やバージョン更新後にカタログ・メタデータが古いままビルドされた。 | 対象シーンを開いて **SPELs-DIecast > Rebuild open scenes** を実行し、シーンとアセットを保存してください。 |
| `EventHubの保持設定を生成できません: ...` | `[EventHub]` クラスに引数2個未満、非 `EventPort`/非 Hub 型の混入、循環依存、寿命衝突などの契約違反がある。 | エラー末尾の詳細に従い、該当 `[EventHub]` 型のコンストラクタ引数と `Lifetime` 設定を修正してください。 |
