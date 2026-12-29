---
title: Error Reference（例外メッセージの解説）
description: SPELs-DIecast の例外・Console メッセージ（SPELS0001〜）の発生条件・原因・直し方・よくある例。
---

# Error Reference（例外メッセージの解説）

SPELs-DIecast の例外と Console の警告・エラーは、**英語のメッセージ**に `SPELS0007` のような **ID** と、このページの URL を付けて出ます。このページは、ID ごとの日本語の解説です。

```text
SPELS0004: Foo: The Mold's scope type is not set. Set it in the MoldMetadata Inspector. (https://stonekiln.github.io/SPELs-DIecast_Reference/errors#spels0004)
```

- **ID で引く。** Console の文章をそのまま検索するより、ID（`SPELS0004`）を、このページの検索かブラウザの検索で探すほうが確実です。メッセージの `{...}` の部分は、場面ごとの名前や値に置き換わります。
- **ID は変わりません。** 一度公開した ID の番号と意味は保たれ、欠番も再利用しません。同じ原因の複数の箇所は、同じ ID を使います（文章は場面に合わせて少し違います）。
- **各 ID の構成。** 「発生条件」「原因」「直し方」「よくある例」の4項目で統一しています。
- Editor の Inspector の案内（HelpBox）のうち、原因が ID に対応するものは、同じ ID を付けています。それ以外の Inspector・設定画面・メニューの文言は、英語だけで ID はありません。
- メッセージの文章を `Contains` で調べるテストやログの監視は、日本語の語句から ID（例: `SPELS0058`）で調べる形に直してください（1.1.2 の変更）。

::: tip 一覧の一次情報
ID の割り当て表（欠番の管理を含む）は、開発側の記録 `docs/spels-error-ids.md`（AIWorkSpace）にあります。このページは利用者向けの解説です。
:::

## 目次

- **Mold の事前生成・スコープ型**: [SPELS0001](#spels0001)、[SPELS0002](#spels0002)、[SPELS0003](#spels0003)、[SPELS0004](#spels0004)、[SPELS0005](#spels0005)、[SPELS0006](#spels0006)、[SPELS0007](#spels0007)、[SPELS0008](#spels0008)、[SPELS0009](#spels0009)、[SPELS0010](#spels0010)、[SPELS0011](#spels0011)、[SPELS0012](#spels0012)、[SPELS0013](#spels0013)
- **Spawn・プール・Lifetime**: [SPELS0014](#spels0014)、[SPELS0015](#spels0015)、[SPELS0016](#spels0016)、[SPELS0017](#spels0017)、[SPELS0018](#spels0018)、[SPELS0019](#spels0019)、[SPELS0020](#spels0020)、[SPELS0021](#spels0021)、[SPELS0022](#spels0022)、[SPELS0023](#spels0023)、[SPELS0024](#spels0024)、[SPELS0025](#spels0025)、[SPELS0026](#spels0026)、[SPELS0027](#spels0027)、[SPELS0028](#spels0028)、[SPELS0029](#spels0029)、[SPELS0030](#spels0030)、[SPELS0031](#spels0031)、[SPELS0032](#spels0032)、[SPELS0033](#spels0033)、[SPELS0034](#spels0034)、[SPELS0035](#spels0035)、[SPELS0036](#spels0036)
- **Mold パス・カタログ**: [SPELS0037](#spels0037)、[SPELS0038](#spels0038)、[SPELS0039](#spels0039)、[SPELS0040](#spels0040)、[SPELS0041](#spels0041)、[SPELS0042](#spels0042)、[SPELS0043](#spels0043)、[SPELS0044](#spels0044)、[SPELS0045](#spels0045)
- **EventHub・Lifetime 登録**: [SPELS0046](#spels0046)、[SPELS0047](#spels0047)、[SPELS0048](#spels0048)、[SPELS0049](#spels0049)、[SPELS0050](#spels0050)、[SPELS0051](#spels0051)、[SPELS0052](#spels0052)、[SPELS0053](#spels0053)、[SPELS0054](#spels0054)、[SPELS0055](#spels0055)
- **Input System**: [SPELS0056](#spels0056)、[SPELS0057](#spels0057)
- **Editor: Mold の事前生成・ビルド**: [SPELS0058](#spels0058)、[SPELS0059](#spels0059)、[SPELS0060](#spels0060)、[SPELS0061](#spels0061)、[SPELS0062](#spels0062)、[SPELS0063](#spels0063)、[SPELS0064](#spels0064)、[SPELS0065](#spels0065)、[SPELS0066](#spels0066)、[SPELS0067](#spels0067)、[SPELS0068](#spels0068)、[SPELS0069](#spels0069)、[SPELS0070](#spels0070)、[SPELS0071](#spels0071)、[SPELS0072](#spels0072)、[SPELS0073](#spels0073)、[SPELS0074](#spels0074)、[SPELS0075](#spels0075)、[SPELS0076](#spels0076)、[SPELS0077](#spels0077)、[SPELS0078](#spels0078)、[SPELS0079](#spels0079)、[SPELS0080](#spels0080)、[SPELS0081](#spels0081)、[SPELS0082](#spels0082)
- **Editor: 設定・プレビュー・Input System 生成**: [SPELS0083](#spels0083)、[SPELS0084](#spels0084)、[SPELS0085](#spels0085)、[SPELS0086](#spels0086)、[SPELS0087](#spels0087)、[SPELS0088](#spels0088)、[SPELS0089](#spels0089)、[SPELS0090](#spels0090)、[SPELS0091](#spels0091)、[SPELS0092](#spels0092)、[SPELS0093](#spels0093)、[SPELS0094](#spels0094)、[SPELS0095](#spels0095)、[SPELS0096](#spels0096)、[SPELS0097](#spels0097)、[SPELS0098](#spels0098)
- **1.2.0 の生成先・検査・出力**: [SPELS0099](#spels0099)、[SPELS0100](#spels0100)、[SPELS0101](#spels0101)、[SPELS0102](#spels0102)、[SPELS0103](#spels0103)、[SPELS0104](#spels0104)、[SPELS0105](#spels0105)、[SPELS0106](#spels0106)、[SPELS0107](#spels0107)、[SPELS0108](#spels0108)、[SPELS0111](#spels0111)、[SPELS0112](#spels0112)、[SPELS0113](#spels0113)、[SPELS0114](#spels0114)、[SPELS0115](#spels0115)
- **1.3.0 の Ownership**: [SPELS0109](#spels0109)、[SPELS0110](#spels0110)
- **1.4.0 の追加**: [SPELS0116](#spels0116)、[SPELS0117](#spels0117)、[SPELS0118](#spels0118)、[SPELS0119](#spels0119)、[SPELS0120](#spels0120)、[SPELS0121](#spels0121)、[SPELS0122](#spels0122)、[SPELS0123](#spels0123)、[SPELS0124](#spels0124)
- **1.5.0 の追加**: [SPELS0125](#spels0125)、[SPELS0126](#spels0126)、[SPELS0127](#spels0127)

---

## Mold の事前生成・スコープ型

### SPELS0001 {#spels0001}

`The Mold has not been baked. In the Editor, run SPELs-DIecast > Rebuild open scenes.`

- **発生条件**: Mold の事前生成情報（MoldMetadata の保存データ）が無い、または古い保存形式のまま実行時に使われたとき。
- **原因**: Mold の Prefab を編集・追加した後に再生成していない、`Library` を消した、パッケージを更新して保存形式が変わった、のいずれか。
- **直し方**: Unity メニューの `SPELs-DIecast > Rebuild open scenes` を実行する。Play 開始時とビルド時は自動で再生成されるので、Edit Mode で Mold を直接 Instantiate している場合に起きやすい。
- **よくある例**: パッケージを更新した直後に、再生成せずスクリプトから Mold を生成した。

### SPELS0002 {#spels0002}

`The spawn target is missing, or the Mold has not been baked.`

- **発生条件**: Spawner の登録時に、生成先の Transform が無い、または対象の Mold に事前生成情報が無いとき。
- **原因**: Spawner が破棄された後に登録された、または Prefab が Mold として事前生成されていない。
- **直し方**: Spawner が生きている間に登録する。Mold なら `SPELs-DIecast > Rebuild open scenes` で再生成する（ID: [SPELS0001](#spels0001)）。
- **よくある例**: `builder.Register(prefab)` に、`PrefabRoot` の外の普通の Prefab を渡した。

### SPELS0003 {#spels0003}

`The Spawner has no owner component, factory table or parent Lifetime.`

- **発生条件**: 属性版の `builder.Register()` を使う Spawner が、所有コンポーネント・Factory 対応表・親 Lifetime のどれかを持たないまま登録されたとき。
- **原因**: Spawner の `MonoBehaviour` が破棄済み、または Mold の外（親 `LifetimeObject` が無い場所）に置かれている。
- **直し方**: Spawner を `LifetimeObject` の配下の Mold に置き、再生成する。
- **よくある例**: シーンの Mold の外に Spawner 付きのオブジェクトを置いた。

### SPELS0004 {#spels0004}

`{Mold}: The Mold's scope type is not set.`

- **発生条件**: Mold の Prefab にスコープ型（`LifetimeObject` の派生型）が設定されていないとき。Spawner の登録時、置いた Mold の検査時、Factory が参照する Mold の検査時に出る。
- **原因**: Mold の Inspector の「スコープ型」が空のまま。Factory で生成する Mold と、シーンに置く Mold では必須。`1.2.0+` の **Validate Molds** は、どちらでもない Mold（Prefab Variant の元など）の未設定を、情報として知らせる。
- **直し方**: 元の Prefab を選び、MoldMetadata の Inspector でスコープ型を選ぶ。
- **よくある例**: 新しく作った Mold のスコープ型を選び忘れた。

### SPELS0005 {#spels0005}

`{Mold}: The Mold's scope type was not found (it may have been renamed or deleted): {type name}`

- **発生条件**: 保存されているスコープ型の名前を、いまのアセンブリから解決できないとき。
- **原因**: スコープ型のクラス名・名前空間・アセンブリを変えた、またはクラスを削除した。
- **直し方**: MoldMetadata の Inspector でスコープ型を選び直す。改名した場合は、選び直した後に再生成する。
- **よくある例**: リファクタリングでスコープ型の名前空間を変えた。

### SPELS0006 {#spels0006}

`{Mold}: The scope type must be a concrete, non-generic LifetimeObject subclass: {type name}`

- **発生条件**: スコープ型が `LifetimeObject` の派生でない、抽象クラス、ジェネリック型のいずれかのとき。
- **原因**: 生成できない型がスコープ型に選ばれている。
- **直し方**: `LifetimeObject` を継承した具象・非ジェネリックのクラスに変える。
- **よくある例**: abstract なクラスをスコープ型にした。

### SPELS0007 {#spels0007}

`{Type}: There are several Factories of the same type. Select one with Inject(out factory, nameof(factory)).`

- **発生条件**: 同じ型の Factory フィールドが複数あるのに、`Inject` でどれか指定しなかったとき。
- **原因**: `Factory<Action>` などを2つ以上持つ部品で、フィールド名を渡していない。
- **直し方**: `resolver.Inject(out factory, nameof(factory))` のようにフィールド名を渡す。
- **よくある例**: 同じ型の Factory を「敵用」「弾用」で2つ持った。

### SPELS0008 {#spels0008}

`{Type}: No factory binding was found. Check the Mold attribute and rebuild.`

- **発生条件**: `Inject` で受けた Factory に対応する事前生成情報が無いとき。
- **原因**: `[Mold("...")]` が付いていない、または付けた後に再生成していない。
- **直し方**: Factory フィールドに `[Mold("パス")]` を付け、`SPELs-DIecast > Rebuild open scenes` を実行する。
- **よくある例**: Factory フィールドを追加したが `[Mold]` を付け忘れた。

### SPELS0009 {#spels0009}

`The scene data has not been generated. In the Editor, run SPELs-DIecast > Rebuild open scenes.`

- **発生条件**: シーンの起動時に、そのシーンの Mold カタログやシーン情報が無いとき。
- **原因**: 再生成が終わっていない、またはシーンを保存し直していない。
- **直し方**: シーンを保存して `SPELs-DIecast > Rebuild open scenes` を実行する。
- **よくある例**: シーンに Mold を置いた直後に、保存せずビルドした。

### SPELS0010 {#spels0010}

`{location}: {Prefab path} has no MoldMetadata. Bake the Mold in the Editor.`

- **発生条件**: 置いた Mold の元の Prefab に `MoldMetadata` が付いていないとき。
- **原因**: Prefab が `PrefabRoot`（既定 `Assets/DIecastMolds`）の外にある、または再生成前。
- **直し方**: Prefab を `PrefabRoot` の下へ移し、再生成する。
- **よくある例**: 普通の Prefab を Mold のつもりでシーンに置いた。

### SPELS0011 {#spels0011}

`{location}: The argument slots of the placed Mold do not match its declaration. Rebuild the Prefab and check the scene overrides.`

- **発生条件**: 置いた Mold の引数スロット数が、スコープ型の `[MoldArgument]` 宣言と一致しないとき。
- **原因**: スコープ型の `[MoldArgument]` を変えた後、Prefab の再生成やシーン側の上書き更新が済んでいない。
- **直し方**: `SPELs-DIecast > Rebuild open scenes` を実行し、置いた Mold の Inspector で引数を入れ直す。
- **よくある例**: `[MoldArgument]` を1つ増やしたが、シーンの Mold を更新していない。

### SPELS0012 {#spels0012}

`{Mold}: The argument {type} of the placed Mold has not been filled in.`

- **発生条件**: シーンに置いた Mold で、`[MoldArgument]` の値が未入力のとき。起動時とビルド時の両方で検出する。
- **原因**: 置いた Mold は全部の引数の入力が必要。
- **直し方**: 置いた Mold の Inspector で、未入力の引数を入力する（左のチェックが入力済みの印）。値を Spawn 時に渡したいなら、シーンに置かず Factory で生成する。
- **よくある例**: 引数が必要な Mold を、値を入れずにシーンに直接置いた。

### SPELS0013 {#spels0013}

`{Mold}: The scope type {type} could not be added.`

- **発生条件**: 置いた Mold にスコープ型を AddComponent できなかったとき。
- **原因**: スコープ型が `MonoBehaviour` として追加できない（`DisallowMultipleComponent` の衝突など）。
- **直し方**: 同じ Mold に `LifetimeObject` が既に付いていないか確認する。Mold の Prefab にはスコープ型を直接付けない。
- **よくある例**: スコープ型を手で Prefab に付けた。

## Spawn・プール・Lifetime

### SPELS0014 {#spels0014}

`Cannot spawn because the owner Lifetime has already ended.`

- **発生条件**: 所有元の `LifetimeObject` が終了（End/Destroy 済み）した後で、Factory の `Spawn` を呼んだとき。
- **原因**: 所有スコープの終了後に、非同期処理やイベントから Spawn が呼ばれた。
- **直し方**: 所有元が終了したら Spawn を呼ばないようにする。購読は `Subscribe` で `.AddTo(context.Lifetime)` に登録し、終了時に解除する。
- **よくある例**: 破棄済みの敵スコープの購読が残り、爆発エフェクトを Spawn しようとした。

### SPELS0015 {#spels0015}

`A pool needs a live owner Lifetime and a retained count of 1 or more.`

- **発生条件**: `PooledFactory` の登録時に、所有 Lifetime が無い、または保持数が 1 未満のとき。
- **原因**: 所有元が破棄済み、または保持数に 0 以下を渡した。
- **直し方**: 保持数は `Inject(out f, maxRetained: n)` で 1 以上を指定する（既定は 64）。
- **よくある例**: `maxRetained: 0` でプールを無効にしようとした。プールしないなら `Factory<T>` を使う。

### SPELS0016 {#spels0016}

`The retained count of a pool must be 1 or more.`

- **発生条件**: `Inject(out f, maxRetained: n)` に 0 以下を渡したとき。
- **原因**: 保持数は、プールに残す個体数の上限なので 1 以上が必要。
- **直し方**: 1 以上を渡す。プールを使わないなら、フィールドの型を `Factory<TDelegate>` にする。
- **よくある例**: `maxRetained: 0` を渡した。

### SPELS0017 {#spels0017}

`The pool has already been configured.`

- **発生条件**: 設定済みのプールを、もう一度設定しようとしたとき。
- **原因**: 内部の二重設定（通常は利用者のコードからは起きない）。
- **直し方**: 同じ Spawner に `PooledFactory` を重複して登録していないか確認する。続く場合は報告する。
- **よくある例**: Spawner の登録処理を2回呼んだ。

### SPELS0018 {#spels0018}

`The pool failed to create an instance.`

- **発生条件**: プールの生成処理が `null` を返したとき。
- **原因**: スコープの生成関数が `null` を返した（内部の不整合）。
- **直し方**: 直前の例外が Console に出ていないか確認する。続く場合は報告する。
- **よくある例**: Mold の Prefab が生成途中で破棄された。

### SPELS0019 {#spels0019}

`The instance ended while it was being started.`

- **発生条件**: 使用開始の処理中に、その個体が終了または破棄されたとき。
- **原因**: `Subscribe` や `Injected` の中で、自分自身の End/Destroy を要求した。
- **直し方**: 使用開始の処理中に自分を終了しない。終了したいなら、使用開始が済んでから End を要求する。
- **よくある例**: `Subscribed` のコールバックで、条件を満たした個体をすぐ End した。

### SPELS0020 {#spels0020}

`The Lifetime has already been prepared.`

- **発生条件**: 準備済みの `LifetimeObject` を、もう一度準備しようとしたとき。
- **原因**: 同じスコープを2回起動した（内部の二重呼び出し）。
- **直し方**: 自分で `LifetimeObject` の起動処理を呼んでいないか確認する。起動は SPELs-DIecast の Factory とシーン起動が行う。
- **よくある例**: スコープ型のメソッドから、起動処理を直接呼んだ。

### SPELS0021 {#spels0021}

`The scope is not prepared yet, or its container has already been built.`

- **発生条件**: コンテナの構築を、準備前に、または構築済みのスコープに対して行ったとき。
- **原因**: 起動の順序が崩れた（内部の二重呼び出し）。
- **直し方**: 起動処理を自分で呼ばない。続く場合は報告する。
- **よくある例**: スコープを手で `AddComponent` して起動処理を呼んだ。

### SPELS0022 {#spels0022}

`Build the parent container first.`

- **発生条件**: 親スコープのコンテナが未構築のまま、子スコープを構築しようとしたとき。
- **原因**: 親子の起動順が逆になっている。
- **直し方**: 親が起動してから子を起動する。通常は Factory とシーン起動が順序を保つ。
- **よくある例**: 親が起動する前に、子の Mold を手で有効化した。

### SPELS0023 {#spels0023}

`The container cannot be built before the scope is prepared.`

- **発生条件**: 準備が終わる前に、コンテナの構築や表示の割り当てを行ったとき。
- **原因**: 起動の順序が崩れた。
- **直し方**: 起動処理を自分で呼ばない。続く場合は報告する。
- **よくある例**: スコープを手で `AddComponent` して、直後にコンテナを触った。

### SPELS0024 {#spels0024}

`{Type}: Starting use did not finish.`

- **発生条件**: 使用開始の処理が最後まで進まなかったとき。
- **原因**: 段階の途中で例外が出た、または非同期の完了通知が呼ばれなかった。
- **直し方**: この ID の前に出ている例外を Console で探して直す。
- **よくある例**: `Injection` の中で例外が出て、使用開始が中断した。

### SPELS0025 {#spels0025}

`{Type} is not in the baked component list.`

- **発生条件**: `ComponentInChild<T>()` などで登録しようとした部品が、事前生成した一覧に無いとき。
- **原因**: 再生成していない、または部品が Mold の外にある。
- **直し方**: `SPELs-DIecast > Rebuild open scenes` を実行する。登録する部品は、同じ Mold の中に置く。
- **よくある例**: 部品を足した直後に、再生成せず Play した。

### SPELS0026 {#spels0026}

`This instance is not in a state where it can be started.`

- **発生条件**: 使用開始を、開始できない状態の個体に対して要求したとき。
- **原因**: 使用中の個体に、もう一度開始を要求した。
- **直し方**: 個体を End してから（プールに戻してから）再度 Spawn する。
- **よくある例**: 返却前の個体に `Spawn` の結果を再利用した。

### SPELS0027 {#spels0027}

`{Type} cannot implement both IViewBindable and IViewUpdatable.`

- **発生条件**: 1つの部品が `IViewBindable`（`View` プロパティ方式）と `IViewUpdatable`（`UpdateView` 方式）の両方を実装しているとき。
- **原因**: 2つの表示更新の方式が同時に宣言された。
- **直し方**: どちらか一方だけを実装する。Editor でプレビューしたい部品は `IViewBindable` にする。
- **よくある例**: 旧方式から移行する途中で、両方のインターフェイスが残った。

### SPELS0028 {#spels0028}

`{Type}.View is null.`

- **発生条件**: `IViewBindable` の `View` が `null` を返したとき。
- **原因**: `View => ViewBinding.Of(...)` を返していない、または初期化前に評価された。
- **直し方**: `View` は毎回同じ `ViewBinding` を返し、`null` にしない。`ViewBinding.Of(source:, update:, updated:)` で作る。
- **よくある例**: `View` を `=> null` のまま実装した。

### SPELS0029 {#spels0029}

`A component that implements IViewBindable is required.`

- **発生条件**: プレビューに、`IViewBindable` を実装していない部品を渡したとき。
- **原因**: プレビューの対象は `View` プロパティ方式の部品だけ。
- **直し方**: 部品に `IViewBindable` を実装する。
- **よくある例**: `IViewUpdatable` だけの部品でプレビューしようとした。

### SPELS0030 {#spels0030}

`A child scope cannot be created in a preview.`

- **発生条件**: プレビューの実行中に、`update` の中から子スコープを作ろうとしたとき。
- **原因**: プレビューは Edit Mode で `update` だけを動かす。子スコープの生成は含まない。
- **直し方**: `update` の中で `Spawn` や子スコープの生成をしない。表示の更新だけにする。
- **よくある例**: `update` の中で `factory.Spawn()` を呼んだ。

### SPELS0031 {#spels0031}

`Exactly {count} view input(s) are required.`

- **発生条件**: `ViewBinding` に渡した表示入力の数が、型の指定と合わないとき。
- **原因**: `Of` に渡す `source` の数が、使う形（1〜3個）と合っていない。
- **直し方**: `source` の数を、使う `ViewBinding.Of` の形（1〜3個）に合わせる。
- **よくある例**: `update` が2引数なのに、`source` を1つしか渡さなかった。

### SPELS0032 {#spels0032}

`{Type} is a type managed by SPELs-DIecast and cannot be used as an argument.`

- **発生条件**: Factory や Mold の引数に、SPELs-DIecast が内部で使う型（`LifetimeArguments`、`LifecycleEventHub`）を指定したとき。
- **原因**: これらの型は DI が内部で注入するため、引数にできない。
- **直し方**: 意味を表す自前の型（例: `record SpawnPosition(Vector3 Value)`）で包んで渡す。
- **よくある例**: `Factory<Action<LifetimeArguments>>` を宣言した。

### SPELS0033 {#spels0033}

`The factory argument type {type} is duplicated.`

- **発生条件**: 同じ型の引数を2つ以上宣言・指定したとき。
- **原因**: 引数は型で区別するため、同じ型を複数渡せない。
- **直し方**: 意味ごとの型で包んで区別する（例: `record SpawnPosition(Vector3 Value)`、`record SpawnVelocity(Vector3 Value)`）。
- **よくある例**: `Action<Vector3, Vector3>` のように同じ型を2つ並べた。

### SPELS0034 {#spels0034}

`The factory argument sets differ.`

- **発生条件**: 再利用する個体へ渡す引数の組が、前回と違うとき。
- **原因**: 同じ Factory で、型の違う引数を渡した。
- **直し方**: Factory の引数の型は固定。同じ Factory には同じ型の組で Spawn する。
- **よくある例**: 2回目の Spawn で、別の型の引数を渡した。

### SPELS0035 {#spels0035}

`The factory argument {type} is missing.`

- **発生条件**: Factory が要求する型の引数が、渡された引数の中に無いとき。
- **原因**: 引数の型が、Factory の宣言と合っていない。
- **直し方**: Factory の型引数（`Action<A, B>` の A, B）と同じ型で渡す。
- **よくある例**: `Factory<Action<SpawnPosition>>` なのに別の型の値を渡した。

### SPELS0036 {#spels0036}

`{location}: A Mold argument type is null.`

- **発生条件**: スコープ型の `[MoldArgument(typeof(T))]` の型が `null` のとき。
- **原因**: `typeof` に渡す型が解決できなかった（削除・改名後のクラスなど）。
- **直し方**: `[MoldArgument]` の型を、存在する型に直す。
- **よくある例**: 引数の型を削除したのに、属性が残っていた。

## Mold パス・カタログ

### SPELS0037 {#spels0037}

`A catalog entry has no Mold reference.`

- **発生条件**: 実行用カタログ（`PrefabCatalog`）の項目に、Mold の参照が入っていないとき。
- **原因**: カタログが壊れている、または参照先の Prefab が削除された。
- **直し方**: `SPELs-DIecast > Rebuild open scenes` でカタログを作り直す。
- **よくある例**: Mold の Prefab を削除したが、再生成していない。

### SPELS0038 {#spels0038}

`The Mold path is duplicated: {path}`

- **発生条件**: カタログに同じ Mold パスが2つあるとき。
- **原因**: 再生成の結果が壊れている、または手で編集された。
- **直し方**: カタログを再生成する。手で編集しない。
- **よくある例**: 生成物のフォルダ（`Assets/SPELs-DIecast/Generated`）を手で書き換えた。

### SPELS0039 {#spels0039}

`The Mold is not in the runtime catalog: {path}`

- **発生条件**: `[Mold("パス")]` で指したパスが、実行用カタログに無いとき。
- **原因**: パスの綴りが違う、または Mold を追加した後に再生成していない。
- **直し方**: パスは `PrefabRoot` からの相対パス（拡張子なし）。綴りを確認し、再生成する。
- **よくある例**: `[Mold("Enemy")]` と書いたが、Prefab の名前は `Enemies/Enemy` だった。

### SPELS0040 {#spels0040}

`A Mold path cannot be empty.`

- **発生条件**: Mold パスが空文字・空白だけのとき。
- **原因**: `[Mold("")]` や、未設定のパスを渡した。
- **直し方**: `PrefabRoot` からの相対パスを書く。
- **よくある例**: `[Mold]` の引数を空にした。

### SPELS0041 {#spels0041}

`A Mold path must be a relative path without a file extension: {path}`

- **発生条件**: Mold パスの前後に空白がある、`/` で始まる・終わる、または `.prefab` が付いているとき。
- **原因**: パスは `PrefabRoot` からの相対パスで、拡張子なしと決まっている。
- **直し方**: `Enemies/Enemy` のように書く（`/Enemies/Enemy.prefab` は不可）。
- **よくある例**: エクスプローラーからコピーしたパスに `.prefab` が付いていた。

### SPELS0042 {#spels0042}

`The Mold path is invalid: {path}`

- **発生条件**: Mold パスに、空の区切り・`.`・`..`・使えない文字が含まれるとき。
- **原因**: パスの形式が不正。
- **直し方**: `A/B/C` の形で、各区間に通常の名前を使う。
- **よくある例**: `Enemies//Enemy` や `../Enemy` と書いた。

### SPELS0043 {#spels0043}

`The Mold reference is missing: {path}`

- **発生条件**: カタログのパスに対応する Mold の参照が空のとき。
- **原因**: 参照先の Prefab が削除された、または再生成前。
- **直し方**: `SPELs-DIecast > Rebuild open scenes` を実行する。
- **よくある例**: Mold の Prefab を移動・削除した。

### SPELS0044 {#spels0044}

`The same Mold path points to different Prefabs across scenes: {path}`

- **発生条件**: 複数のシーンで、同じ Mold パスが別の Prefab を指しているとき。
- **原因**: シーンごとのカタログの食い違い（再生成の漏れ）。
- **直し方**: すべてのシーンを保存し、`SPELs-DIecast > Rebuild open scenes` を実行する。
- **よくある例**: 同じパスの Prefab を差し替えたが、一部のシーンだけ再生成した。

### SPELS0045 {#spels0045}

`The Mold is not registered: {path}`

- **発生条件**: `MoldObjects` に登録されていない Mold を引いたとき。
- **原因**: シーン起動の前に Mold を引いた、または再生成されていない。
- **直し方**: シーンの起動後に使う。再生成する。
- **よくある例**: シーンの読み込み前に Spawner を動かした。

## EventHub・Lifetime 登録

### SPELS0046 {#spels0046}

`The Lifetime value is undefined.`

- **発生条件**: VContainer の `Lifetime` に、定義されていない値を渡したとき。
- **原因**: 列挙型へ範囲外の整数をキャストした。
- **直し方**: `Lifetime.Singleton` などの定義済みの値を使う。
- **よくある例**: `(Lifetime)5` のようにキャストした。

### SPELS0047 {#spels0047}

`{type} has conflicting Lifetimes: {existing} ({origin}) / {new} ({origin})`

- **発生条件**: 同じサービス型を、異なる `Lifetime` で登録しようとしたとき。
- **原因**: イベントや Hub を別々の場所で、違う Lifetime（Singleton と Scoped など）で登録した。
- **直し方**: 1つの型は1つの `Lifetime` に統一する。どこで先に登録されたかはメッセージ内の Origin で分かる。
- **よくある例**: 同じイベントを Installer と別の Hub の両方で、違う Lifetime で登録した。

### SPELS0048 {#spels0048}

`The EventHub references itself in a cycle: {path}`

- **発生条件**: `[EventHub]` が、自分自身を（間接的に）コンストラクタ等で参照しているとき。
- **原因**: Hub が Hub を参照する関係が循環している。
- **直し方**: 循環を断つ。共通部分を別の Hub に切り出す。
- **よくある例**: Hub A が Hub B を、Hub B が Hub A を受け取っている。

### SPELS0049 {#spels0049}

`The EventHub nesting exceeds 8 levels: {path}`

- **発生条件**: Hub の入れ子が 8 段を超えたとき。
- **原因**: Hub が Hub を受け取る関係が深すぎる。
- **直し方**: 階層を浅くする。まとめ過ぎた Hub を分ける。
- **よくある例**: Hub を機能ごとに何段も重ねた。

### SPELS0050 {#spels0050}

`{type} is not an instantiable Hub class.`

- **発生条件**: `[EventHub]` を付けた型が、クラスでない、または abstract のとき。
- **原因**: Hub は生成できるクラスでなければならない。
- **直し方**: 具象クラス（`record` でも可）にする。
- **よくある例**: インターフェイスや abstract クラスに `[EventHub]` を付けた。

### SPELS0051 {#spels0051}

`{type} has no EventHub attribute.`

- **発生条件**: Hub として使う型に `[EventHub]` が付いていないとき。
- **原因**: Hub として登録する型には属性が必要。
- **直し方**: 型に `[EventHub(...)]` を付ける。
- **よくある例**: 普通の record を Hub として登録しようとした。

### SPELS0052 {#spels0052}

`{type} has an invalid Lifetime: {value}`

- **発生条件**: `[EventHub]` に定義されていない `Lifetime` を渡したとき。
- **原因**: 列挙型の範囲外の値。
- **直し方**: `Lifetime.Singleton` などの定義済みの値を使う。
- **よくある例**: `[EventHub((Lifetime)9)]` と書いた。

### SPELS0053 {#spels0053}

`{type} has more than one constructor marked [Inject].`

- **発生条件**: Hub に `[Inject]` 付きのコンストラクタが複数あるとき。
- **原因**: DI が使うコンストラクタを1つに決められない。
- **直し方**: `[Inject]` を付けるコンストラクタは1つにする。
- **よくある例**: コンストラクタを2つ作り、両方に `[Inject]` を付けた。

### SPELS0054 {#spels0054}

`{type} needs at least two parameters in total across the selected constructor and the [Inject] instance methods, including those of base types.`

- **発生条件**: Hub が受け取る依存（コンストラクタと `[Inject]` メソッドの引数）が合計 2 個未満のとき。
- **原因**: Hub は複数の EventPort をまとめるためのもの。1個以下ならまとめる意味がない。
- **直し方**: 2個以上の `EventPort` を受け取るか、Hub を使わず `EventPort` を直接注入する。
- **よくある例**: `EventPort` を1つだけ受け取る Hub を作った。

### SPELS0055 {#spels0055}

`{type}: the parameter {parameter} of {member} ({type}) must be an EventPort or a Hub with the EventHub attribute.`

- **発生条件**: Hub の依存の型が、`EventPort<T>` でも `[EventHub]` 付きの型でもないとき。
- **原因**: Hub には、イベントの受け渡し口と、それをまとめた Hub だけを置ける。
- **直し方**: その引数を `EventPort<T>` か `[EventHub]` 付きの型にする。他の依存は Hub の外で受け取る。
- **よくある例**: Hub に `Transform` や設定の ScriptableObject を受け取らせた。

## Input System

### SPELS0056 {#spels0056}

`{name}: No Action asset is set on the InputSystemHost.`

- **発生条件**: `InputSystemHost` に Action 資産（`.inputactions`）が設定されていないとき。
- **原因**: Inspector の Action 資産が空。
- **直し方**: `InputSystemHost` の Inspector で、使う `InputActionAsset` を設定する。
- **よくある例**: Stage の Mold の `InputSystemHost` を、設定せずに起動した。

### SPELS0057 {#spels0057}

`The Map name is empty.`

- **発生条件**: Map の貸出を、空の Map 名で要求したとき。
- **原因**: `InputMapRequester` の Maps に空の名前がある。
- **直し方**: Maps に Action 資産にある Map 名を入れる（Inspector で一覧から選べる）。
- **よくある例**: Maps の要素を追加したまま、名前を選ばなかった。

## Editor: Mold の事前生成・ビルド

### SPELS0058 {#spels0058}

`The argument {type} cannot be serialized by Unity, so this Mold cannot be placed in a scene. Spawn it from a Factory instead.`

- **発生条件**: シーンに置こうとした Mold の `[MoldArgument]` に、Unity がシリアライズできない型（`Dictionary` など）が含まれるとき。Inspector の案内と、ビルド時の検査の両方に出る。
- **原因**: シーンに置く Mold の引数は Inspector で入力して保存するため、シリアライズできる型だけが使える。
- **直し方**: 引数をシリアライズ可能な型（`[Serializable]` な型、プリミティブ、`UnityEngine.Object` など）にするか、Mold をシーンに置かず Factory で `Spawn` する。
- **よくある例**: 引数に `Dictionary<string, int>` を使った Mold を、シーンに直接置いた。

### SPELS0059 {#spels0059}

`{location}: The Mold attribute must be placed on a Factory field.`

- **発生条件**: `[Mold]` が、Factory 以外のフィールド（インターフェイス型・抽象型を含む）に付いているとき。
- **原因**: `[Mold]` は `Factory<T>` / `PooledFactory<T>` のフィールド専用。
- **直し方**: `[Mold]` を Factory フィールドに付ける。
- **よくある例**: ただの `GameObject` フィールドに `[Mold]` を付けた。

### SPELS0060 {#spels0060}

`{location}: The owning component must implement ILifetimeSpawner.`

- **発生条件**: `[Mold]` 付きの Factory を持つ部品が `ILifetimeSpawner` を実装していないとき。
- **原因**: Factory は、`SpawnConfigure` で登録される Spawner 部品が持つ。
- **直し方**: 部品に `ILifetimeSpawner` を実装し、`SpawnConfigure(SpawnerBuilder builder)` で `builder.Register()` を呼ぶ。
- **よくある例**: ただの `MonoBehaviour` に Factory フィールドを置いた。

### SPELS0061 {#spels0061}

`{location}: A Factory must be a writable instance field.`

- **発生条件**: Factory のフィールドが static・readonly・const のとき。
- **原因**: DI が実行時に Factory を代入するため、書き込み可能なインスタンスフィールドが必要。
- **直し方**: `static` と `readonly` を外す。
- **よくある例**: `readonly Factory<Action> factory;` と宣言した。

### SPELS0062 {#spels0062}

`{location}: The Mold attribute is missing.`

- **発生条件**: Factory フィールドに `[Mold("パス")]` が付いていないとき。
- **原因**: どの Mold を生成するかを属性で決める。
- **直し方**: フィールドに `[Mold("パス")]` を付ける。
- **よくある例**: `Factory` を宣言したが属性を付け忘れた。

### SPELS0063 {#spels0063}

`{location}: Unsupported Factory type. Use Factory<TDelegate> or PooledFactory<TDelegate>.`

- **発生条件**: `[Mold]` を付けたフィールドの型が `Factory<>` でも `PooledFactory<>` でもないとき。
- **原因**: 対応する型は2つだけ。
- **直し方**: `Factory<TDelegate>`（使用終了で破棄）か `PooledFactory<TDelegate>`（プールへ返却）にする。
- **よくある例**: フィールドの型を `Func<...>` のままにした。

### SPELS0064 {#spels0064}

`{location}: The Factory type argument must be an Action or Func with 0 to 3 parameters.`

- **発生条件**: Factory の型引数が `Action` / `Func`（引数 0〜3 個）でないとき。
- **原因**: `Spawn` の引数は最大3個まで。
- **直し方**: 引数を3個以内にし、それ以上は1つの型にまとめる。
- **よくある例**: 引数が4個の `Action<A, B, C, D>` を使った。

### SPELS0065 {#spels0065}

`{location}: A Factory field of a base class cannot be hidden by a field with the same name.`

- **発生条件**: 基底クラスと同じ名前の Factory フィールドを、派生クラスで宣言したとき。
- **原因**: 同名だと、どちらの Factory か区別できない。
- **直し方**: 派生側のフィールド名を変える。
- **よくある例**: 基底の `spawn` と同じ名前の `spawn` を派生に置いた。

### SPELS0066 {#spels0066}

`{location}: No Prefab matches the Mold path: {path} (Mold folder: {PrefabRoot})`

- **発生条件**: `[Mold("パス")]` のパスに対応する Prefab が、Mold のフォルダに無いとき。
- **原因**: パスの綴り違い、Prefab が Mold のフォルダの外にある、またはフォルダ自体が無い。
- **直し方**: Prefab を `ProjectSettings > SPELs-DIecast` で示された Mold フォルダの下に置き、パスを合わせる。フォルダが無ければ、同じ設定画面で作成できる。
- **よくある例**: `[Mold("Boss")]` と書いたが、Prefab が `Enemies/Boss` にあった。

### SPELS0067 {#spels0067}

`{location}: The [MoldArgument] declarations of Mold {path} do not match the Factory arguments. Missing: [{types}], undeclared: [{types}].`

- **発生条件**: Factory の引数の型の集合が、参照先 Mold のスコープ型の `[MoldArgument]` と一致しないとき。
- **原因**: 呼ぶ側（Factory）と受ける側（Mold）で、引数の型が食い違っている。
- **直し方**: メッセージの「Missing」「undeclared」を見て、片方に合わせる。順序は問わない。
- **よくある例**: Mold に `[MoldArgument(typeof(SpawnPosition))]` を足したが、Factory の型引数は `Action` のままだった。

### SPELS0068 {#spels0068}

`There are Mold paths that differ only by case: {path}`

- **発生条件**: 大文字・小文字だけが違う Mold パスが複数あるとき。
- **原因**: Windows と macOS の大文字小文字を区別しないファイルシステムで衝突する。
- **直し方**: Prefab の名前を、大文字小文字以外で区別する。
- **よくある例**: `Enemy.prefab` と `enemy.prefab` を別々に作った。

### SPELS0069 {#spels0069}

`The RootLifetimeScope of SPELs-DIecast is set in VContainerSettings. Clear this setting, because the Root is created from the scene data.`

- **発生条件**: VContainer の設定資産の `RootLifetimeScope` に、SPELs-DIecast の `RootLifetimeScope` が設定されているとき。
- **原因**: SPELs-DIecast の Root はシーンのデータから作られるため、VContainer の自動 Root と二重になる。
- **直し方**: `VContainerSettings` の `Root Lifetime Scope` を空にする。
- **よくある例**: VContainer の手順に従って、Root を設定してしまった。

### SPELS0070 {#spels0070}

`The Mold cannot be baked because it contains a Missing Script.`

- **発生条件**: Mold の部品に、スクリプトが見つからない（Missing）ものがあるとき。
- **原因**: スクリプトを削除・改名した、またはアセンブリが変わった。
- **直し方**: Prefab を開き、Missing のコンポーネントを削除するか、スクリプトを直す。
- **よくある例**: クラスを削除したが、Prefab から外していなかった。

### SPELS0071 {#spels0071}

`{path}: A Mold is nested inside a Mold as a nested Prefab ({nested path}). Move the nested Prefab outside {PrefabRoot}, or place it as an independent Mold.`

- **発生条件**: Mold の中に、別の Mold が Prefab の入れ子として入っているとき（Prefab 内、またはシーンに置いた Mold の中）。
- **原因**: 1つの Mold は1つのスコープの単位。入れ子にすると子のスコープが作れず、平坦化されてしまうため禁止している。
- **直し方**: 入れ子にする Prefab を Mold のフォルダの外へ移す（普通の Prefab にする）。独立したスコープが必要なら、別の Mold として Spawn するかシーンに置く。
- **よくある例**: Mold の中に、別の Mold の Prefab を子として入れた。

### SPELS0072 {#spels0072}

`{path}: Do not place a LifetimeObject directly inside a Mold.`

- **発生条件**: Mold の Prefab の中に、`LifetimeObject`（スコープ）が直接置かれているとき。
- **原因**: スコープは Mold の `MoldMetadata` のスコープ型から実行時に付けるもの。
- **直し方**: Prefab から `LifetimeObject` を外し、MoldMetadata の Inspector でスコープ型として選ぶ。
- **よくある例**: Prefab に、スコープ型のコンポーネントを手で付けた。

### SPELS0073 {#spels0073}

`The dependency Mold is missing: {path}`

- **発生条件**: ある Mold の Factory が参照する別の Mold が、見つからないとき。
- **原因**: 参照先の Prefab が削除・移動された。
- **直し方**: `[Mold("パス")]` のパスを直すか、Prefab を戻して再生成する。
- **よくある例**: 参照されている Prefab をフォルダ移動した。

### SPELS0074 {#spels0074}

`Save the scene that uses SPELs-DIecast first.`

- **発生条件**: SPELs-DIecast を使うシーンが、まだ保存されていない（ファイルが無い）とき。
- **原因**: カタログは、シーンのファイルを元に作る。
- **直し方**: シーンを保存してから再生成・Play・ビルドする。
- **よくある例**: 新規シーンのまま Play しようとした。

### SPELS0075 {#spels0075}

`{scene}: {path}: Add components of a placed Mold to the original Prefab.`

- **発生条件**: シーンに置いた Mold に、そのシーン上でだけ部品を追加しているとき。
- **原因**: Mold の部品は事前生成の対象で、シーン側で追加した部品は反映されない。
- **直し方**: 部品を元の Prefab に追加する。
- **よくある例**: シーンのインスタンスに `Add Component` した。

### SPELS0076 {#spels0076}

`{scene}: {path}: The placed Mold cannot be identified because the hierarchy of the scene being built differs from the saved scene. Check for build steps that change the scene hierarchy before SPELs-DIecast runs.`

- **発生条件**: ビルド中のシーンの階層が、保存したシーンと食い違い、置いた Mold を特定できないとき。
- **原因**: SPELs-DIecast より前に動くビルド処理（`IProcessSceneWithReport` など）が、シーンの階層を変えた。
- **直し方**: そのビルド処理の実行順を SPELs-DIecast より後にするか、階層を変えない。
- **よくある例**: シーンのオブジェクトを並べ替えるビルド前処理がある。

### SPELS0077 {#spels0077}

`{path} holds an asset that is not a PrefabCatalog. Stopped to avoid overwriting it. Move or delete it, then run again.`

- **発生条件**: カタログを書く場所に、別の種類の資産があるとき。
- **原因**: 資産を上書きしないために止めている（`Library` の不整合や、手で置いたファイル）。
- **直し方**: そのパスの資産を退避または削除して、もう一度実行する。
- **よくある例**: 生成物のフォルダに、別の資産を置いた。

### SPELS0078 {#spels0078}

`Run this in Edit Mode.`

- **発生条件**: Play 中に、`Rebuild open scenes` や事前生成を実行したとき。
- **原因**: 事前生成は Edit Mode でだけ動く。
- **直し方**: Play を止めてから実行する。
- **よくある例**: Play 中にメニューから再生成した。

### SPELS0079 {#spels0079}

`Run MoldAuthoring.PrepareBuild(options.scenes) first: {scene}`

- **発生条件**: ビルド対象シーンのカタログが無いとき。`EditorBuildSettings.scenes` 以外のシーンを自前のスクリプトでビルドすると起きる。
- **原因**: ビルド前の事前生成が呼ばれていない。
- **直し方**: `BuildPipeline.BuildPlayer` の直前に、`MoldAuthoring.PrepareBuild(options.scenes)` を呼ぶ（`1.4.x` までは `MoldBaker.PrepareBuild`。メッセージもその名前で出る）。
- **よくある例**: CI の自作ビルドスクリプトが、事前生成を呼んでいなかった。

### SPELS0080 {#spels0080}

`The scene and its catalog do not match. Save the scene and rebuild: {scene}`

- **発生条件**: シーンの内容から求めた Mold の一覧が、保存されたカタログと違うとき。
- **原因**: シーンを変えた後に、再生成していない。
- **直し方**: シーンを保存して `SPELs-DIecast > Rebuild open scenes` を実行する。
- **よくある例**: Mold を差し替えたが、保存しないままビルドした。

### SPELS0081 {#spels0081}

`SPELs-DIecast needs Reload Scene on entering Play Mode. Check Enter Play Mode Settings.`

- **発生条件**: Play 開始時に、`Enter Play Mode Settings` で「Reload Scene」が無効になっているとき。
- **原因**: シーンの再読み込みを省くと、事前生成の結果が Play に反映されない。
- **直し方**: `Project Settings > Editor > Enter Play Mode Settings` で `Reload Scene` を有効にする。
- **よくある例**: Play 開始を速くするために、Reload Scene を切っていた。

### SPELS0082 {#spels0082}

`Cannot generate the EventHub retention settings: {reason}`

- **発生条件**: ビルド時に、`[EventHub]` を IL2CPP のコード削減から守る設定（`link.xml`）を作れないとき。
- **原因**: Hub の検査に失敗した（原因は続くメッセージにある）。
- **直し方**: 続くメッセージの内容（`SPELS` から始まる別の ID があればその ID）に従って Hub を直す。
- **よくある例**: Hub の依存が `EventPort` でない型を含んでいた。

## Editor: 設定・プレビュー・Input System 生成

### SPELS0083 {#spels0083}

`Specify a folder under Assets (for example: {default}).`

- **発生条件**: `ProjectSettings/SPELs-DIecast.json` の `prefabRoot`、または設定画面で、`Assets` の外・直下だけのパスを指定したとき。
- **原因**: Mold のフォルダは `Assets/<フォルダ>` の形でなければならない。
- **直し方**: `Assets/DIecastMolds` のように、`Assets` の下のフォルダを指定する。
- **よくある例**: `Packages/...` やプロジェクトの外のフォルダを指定した。

### SPELS0084 {#spels0084}

`The path cannot contain empty separators, "." or "..".`

- **発生条件**: Mold のフォルダのパスに、空の区切り（`//`）・`.`・`..` が含まれるとき。
- **原因**: パスの形式が不正。
- **直し方**: `Assets/A/B` の形の、通常の名前だけで書く。
- **よくある例**: `Assets/../Molds` と書いた。

### SPELS0085 {#spels0085}

`The Mold folder cannot be inside the generated folder ({generated}).`

- **発生条件**: Mold のフォルダを、生成物のフォルダ（`Assets/SPELs-DIecast/Generated`）の中にしたとき。
- **原因**: 生成物は再生成で書き換わるため、Prefab を置く場所と分けている。
- **直し方**: 生成物のフォルダの外を指定する。
- **よくある例**: `Assets/SPELs-DIecast/Generated/Molds` を指定した。

### SPELS0086 {#spels0086}

`Cannot read {file}, so the default {default} is used: {reason}`

- **発生条件**: 設定ファイル `ProjectSettings/SPELs-DIecast.json` を読めないとき（JSON の壊れなど）。
- **原因**: ファイルが壊れている、または読み取れない。
- **直し方**: ファイルの JSON を直す。消すと既定の `Assets/DIecastMolds` に戻る。
- **よくある例**: マージの競合マーカーが JSON に残っていた。

### SPELS0087 {#spels0087}

`{file}: prefabRoot is invalid, so the default {default} is used: {reason}`

- **発生条件**: 設定ファイルの `prefabRoot` の値が不正なとき。
- **原因**: パスの形式が不正（理由はメッセージの末尾に出る）。
- **直し方**: 末尾の理由に従って `prefabRoot` を直す。
- **よくある例**: `prefabRoot` に `Packages/...` を書いた。

### SPELS0088 {#spels0088}

`Saved preview inputs were discarded because the components changed.`

- **発生条件**: Mold の部品の構成が変わり、保存してあったプレビュー入力を破棄したとき（警告）。
- **原因**: 部品を追加・削除・入れ替えたため、保存した入力と対応が取れない。
- **直し方**: 必要なら、プレビューの入力を入れ直す。動作には影響しない。
- **よくある例**: Mold に `IViewBindable` の部品を追加した。

### SPELS0089 {#spels0089}

`{Type}.View could not be read. {reason}`

- **発生条件**: 事前生成の最中に `View` を取得しようとして、例外が出たとき（警告）。
- **原因**: `View` のプロパティの中で、Edit Mode で使えないもの（未初期化の参照など）を触っている。
- **直し方**: `View` の組み立てで、実行時にしか無い参照を使わない。メッセージ末尾の理由を確認する。
- **よくある例**: `View` の中で `GetComponent` の結果を、初期化前に参照した。

### SPELS0090 {#spels0090}

`{Type}.{input}: the type {type} cannot be serialized in the Unity Inspector.`

- **発生条件**: `ViewBinding` の入力の型が、Inspector でシリアライズできないとき。
- **原因**: プレビュー入力は Inspector で入力して保存するため、Unity がシリアライズできる型だけ使える。
- **直し方**: 入力の型をシリアライズ可能な型にする（`[Serializable]` な型、プリミティブ、`UnityEngine.Object` など）。
- **よくある例**: 入力に `Dictionary` を使った。

### SPELS0091 {#spels0091}

`Old preview inputs of {Type} were discarded because the argument set changed.`

- **発生条件**: `ViewBinding` の入力の構成が変わり、保存してあった古いプレビュー入力を破棄したとき（警告）。
- **原因**: 入力を足す・消す・型を変えた。
- **直し方**: 必要なら、プレビューの入力を入れ直す。動作には影響しない。
- **よくある例**: `ViewBinding.Of` の `source` を1つ増やした。

### SPELS0092 {#spels0092}

`{upper map} / {lower map}: {path} overlaps. If both can be active at the same time, set their order in InputMapPriority.`

- **発生条件**: `.inputactions` から Input System のイベントを生成するとき、2つの Map が同じキーを bind しているとき（警告）。
- **原因**: 同時に有効な Map で同じキーが重なると、どちらが押下を受けるか決まらない。
- **直し方**: `InputMapPriority` で Map の順位を設定する（上位が先に受ける）。同時に有効にしないなら無視してよい。
- **よくある例**: Gameplay と UI の Map が、同じ `Space` キーを使っていた。

### SPELS0093 {#spels0093}

`{map}/{action}: Skipped because it would get the same identifier ({identifier}) as another Action. Rename it.`

- **発生条件**: イベント生成のとき、別の Action と同じ C# 識別子になる Action があるとき（警告。その Action は生成されない）。
- **原因**: 名前の記号や大文字小文字を除くと同じになる Action が複数ある。
- **直し方**: 片方の Action の名前を変える。
- **よくある例**: `Fire` と `fire` を同じ Map に作った。

### SPELS0094 {#spels0094}

`Skipped: a PassThrough Action has no defined phase. Handle it with a hand-written bridge.`

- **発生条件**: イベント生成の対象に、`PassThrough` 型の Action があるとき（警告。その Action は生成されない）。
- **原因**: PassThrough は開始・完了の位相が定まらないため、イベントにできない。
- **直し方**: 手書きの橋渡し（`Action` を購読してゲームのイベントへ変換するクラス）で扱う。
- **よくある例**: マウスの移動を `PassThrough` で定義した。

### SPELS0095 {#spels0095}

`Skipped: the value type cannot be determined from expectedControlType "{type}" (Axis, Integer, Vector2 and Vector3 are supported).`

- **発生条件**: `Value` 型の Action の `expectedControlType` が、対応外のとき（警告。その Action は生成されない）。
- **原因**: 値の型を決められない（対応は Axis・Integer・Vector2・Vector3）。
- **直し方**: `expectedControlType` を対応する型にする。
- **よくある例**: `expectedControlType` を `Button` にした `Value` の Action を作った。

### SPELS0096 {#spels0096}

`{path} is outside Assets, so no events are generated. Copy it under Assets first.`

- **発生条件**: `Assets` の外（`Packages` など）にある `.inputactions` から生成しようとしたとき（警告）。
- **原因**: 生成物は `Assets` の下へ書く決まり。
- **直し方**: `.inputactions` を `Assets` の下へ複製してから生成する。
- **よくある例**: パッケージ内のサンプルの `.inputactions` から生成しようとした。

### SPELS0097 {#spels0097}

`{path} was not written by the generator, so it is not overwritten. Rename it, or delete it and generate again.`

- **発生条件**: 生成先に、生成器が書いたものではないファイルが既にあるとき（警告。何も書かない）。
- **原因**: 利用者が自分で書いた同名のファイルを無断で上書きしないため。
- **直し方**: 自分のファイルなら名前を変える。要らないなら削除してから生成する。
- **よくある例**: 同じ名前の自作の `*InputEvents.cs` があった。

### SPELS0098 {#spels0098}

`VContainer diagnostics (EnableDiagnostics in VContainerSettings) is on for a Player build that is not a Development build. ...`

- **発生条件**: Development Build でない Player をビルドするとき、`VContainerSettings` の Enable Diagnostics が on（警告。`1.1.4+`）。
- **原因**: VContainer の診断は、登録ごとにスタックトレースを集める。Player の個体生成の時間が、登録数に比例して増える（値は環境とプロジェクトで変わる）。
- **直し方**: `VContainerSettings` の Enable Diagnostics を off にする。診断ウィンドウを使うあいだだけ on にし、on のまま Player を計測するときは Development Build にする。警告は知らせるだけで、設定は変わらず、ビルドも止まらない。
- **よくある例**: 開発中に on にしたまま、配布用のビルドを作った。

## 1.2.0 の生成先・検査・出力

### SPELS0099 {#spels0099}

`The generated folder and the Mold folder ({root}) cannot contain each other.`

- **発生条件**: `generatedRoot` か `prefabRoot` を保存するときに、2 つのフォルダが入れ子になるとき（`1.2.0+`）。
- **原因**: 生成物と Mold が同じ場所に混ざると、生成物が Mold として扱われる。
- **直し方**: どちらかを、もう一方の外のフォルダにする。
- **よくある例**: Mold フォルダの下に `Generated` を作って指定した。

### SPELS0100 {#spels0100}

`The generated folder cannot be inside a folder named "{segment}", because Unity excludes it from the build or always includes it.`

- **発生条件**: `generatedRoot` が `Resources`・`Editor` などの特別なフォルダの中のとき（`1.2.0+`）。
- **原因**: 特別なフォルダの中身は、ビルドから除かれるか、常に含まれる。
- **直し方**: 通常のフォルダを指定する。
- **よくある例**: `Assets/Game/Resources/Generated` を指定した。

### SPELS0101 {#spels0101}

`The generated folder cannot contain "{segment}", because Unity does not import folders with this name.`

- **発生条件**: `generatedRoot` の途中に、`~` で終わる、`.` で始まるなど、Unity が取り込まない名前があるとき（`1.2.0+`）。
- **原因**: 取り込まれないフォルダのカタログは、ビルドに入らない。
- **直し方**: 取り込まれる名前にする。
- **よくある例**: `Assets/Generated~` を指定した。

### SPELS0102 {#spels0102}

`The generated folder cannot contain "{segment}", because the name is not valid on every platform.`

- **発生条件**: `generatedRoot` の途中に、ほかの OS で使えない名前があるとき（`1.2.0+`）。
- **原因**: 1 台の PC で動いても、別の PC や CI で失敗する。
- **直し方**: どの OS でも使える名前にする。
- **よくある例**: `Assets/Gen:1` のような名前を指定した。

### SPELS0103 {#spels0103}

`Specify a folder inside the project, relative to its root (for example: Docs/spels). Folders managed by Unity or git cannot be used.`

- **発生条件**: `ai.outputRoot` に、プロジェクトの外、絶対パス、`Library`・`Logs`・`Temp`・`.git` などを指定したとき（`1.2.0+`）。
- **原因**: 出力は、プロジェクトの中の、利用者が管理するフォルダに書く。
- **直し方**: プロジェクトのルートから見た相対パスにする。
- **よくある例**: `Logs/spels-ai` を指定した。

### SPELS0104 {#spels0104}

`The generated assets cannot be moved, so nothing was changed. {reasons}`

- **発生条件**: `generatedRoot` を変えたときに、移せないカタログがあるとき（`1.2.0+`）。何も変えない。
- **原因**: 移動先に同じ名前の資産がある、移動先が作れない、など。
- **直し方**: 理由に出たファイルを直してから、もう一度保存する。
- **よくある例**: 移動先に、手で置いた `Catalog_*.asset` があった。

### SPELS0105 {#spels0105}

`The generated assets could not be moved back after a failure. Move them by hand in the Project window: {paths}`

- **発生条件**: 移動の途中で失敗し、戻す移動も失敗したとき（`1.2.0+`）。
- **原因**: ファイルのロックなど、Unity の外の理由が多い。
- **直し方**: 表示されたパスの資産を、Project ウィンドウで元の場所へ移す。Explorer では移さない（GUID が変わる）。
- **よくある例**: ほかのプロセスがファイルを開いていた。

### SPELS0106 {#spels0106}

`{file} cannot be read, so it was not overwritten. Fix or delete the file, then save again: {reason}`

- **発生条件**: 設定ファイルが壊れている状態で、設定を保存しようとしたとき（`1.2.0+`）。
- **原因**: 手で直せる内容を、画面の保存で消さないため。
- **直し方**: ファイルを直すか削除してから、もう一度保存する。
- **よくある例**: マージの衝突の印が残った JSON を保存した。

### SPELS0107 {#spels0107}

`{file}: {name} is invalid, so {fallback} is used: {reason}`

- **発生条件**: 設定ファイルの値が使えないとき（エラー表示。`1.2.0+`）。
- **原因**: 型の誤りや、使えないパス。
- **直し方**: 表示された名前の値を直す。
- **よくある例**: `"ai.enabled": "yes"` のように、真偽値を文字列で書いた。

### SPELS0108 {#spels0108}

`{scene}: A catalog for this scene is outside the generated folder: {path}. A new one is created at {path}.`

- **発生条件**: シーンのカタログが、今の `generatedRoot` の外に残っているとき（警告。`1.2.0+`）。
- **原因**: 手で移した、または設定ファイルだけを書き換えた。
- **直し方**: 古いカタログが不要なら削除する。使うなら、設定の生成先へ移す。自動では消さない。
- **よくある例**: `SPELs-DIecast.json` の `generatedRoot` を直接書き換えた。

### SPELS0111 {#spels0111}

`{Mold}: {object}: {Type} could not be injected because {type} could not be resolved in {Scope} or its parents. ...`

- **発生条件**: `Injection` の中で、依存の型を解決できずに失敗したとき（警告。例外はそのまま出る。`1.2.0+`）。
- **原因**: 必要な型が、そのスコープか親で登録されていない、または Mold が想定と違う親の下で生成された。
- **直し方**: 表示された部品が受け取る型を、持つべきスコープの `Install` で登録する。生成する親も確かめる。
- **よくある例**: 子のスコープで使うサービスを、兄弟のスコープに登録した。

### SPELS0112 {#spels0112}

`{asset}: {object}.{field}: The referenced object is missing (it was deleted, or its file was not imported).`

- **発生条件**: **Validate Molds** で、シリアライズされた参照の先が無いとき（`1.2.0+`）。
- **原因**: 参照先を削除した、または参照先のファイルが取り込まれていない。
- **直し方**: 参照を付け直すか、参照先を戻す。
- **よくある例**: Git に入れていないアセットを参照した Prefab を、別の PC で開いた。

### SPELS0113 {#spels0113}

`{asset}: {object}.{field}: No object is assigned.`

- **発生条件**: **Validate Molds** で、利用者のスクリプトの参照が空のとき（情報。JSON にだけ載る。`1.2.0+`）。
- **原因**: 任意の参照か、付け忘れ。SPELs からは区別できない。
- **直し方**: 必要な参照なら付ける。任意なら、そのままでよい。
- **よくある例**: 保存の前に参照先を破棄して、空のまま保存した。

### SPELS0114 {#spels0114}

`The AI support output is off. Turn it on in Project Settings > SPELs-DIecast, or set ai.enabled in {file}.`

- **発生条件**: `MoldBatch.Export` を、`ai.enabled` が off のまま実行したとき（`1.2.0+`）。
- **原因**: AI 向けの出力は、既定で off。
- **直し方**: Project Settings で有効にするか、設定ファイルに `"ai.enabled": true` を書く。
- **よくある例**: CI で有効化せずに Export を呼んだ。

### SPELS0115 {#spels0115}

`-spelsReport needs a file path.`

- **発生条件**: `-spelsReport` の後にパスがないとき（`1.2.0+`）。
- **原因**: 引数の書き忘れ。
- **直し方**: `-spelsReport Logs/spels.json` のように、パスを続ける。
- **よくある例**: `-spelsReport -quit` のように書いた。

## 1.3.0 の Ownership

### SPELS0109 {#spels0109}

`OwnedLifetime.Usage can only be used while the scope is in use. The use has not started, or has already ended.`

- **発生条件**: 使用が始まる前か終わった後に、`IOwnershipTracker.Track` へ `OwnedLifetime.Usage` を指定したとき（`1.3.0+`）。
- **原因**: `Usage` の対象は今の使用の終わりに破棄する。使用中でないと、いつ破棄するかが決まらない。
- **直し方**: `Injection` や購読の中など、使用の最中に呼ぶ。プールへ返っても残す対象は `OwnedLifetime.Scope` にする。
- **よくある例**: 返却の後に遅れて動いたコールバックから預けた。

### SPELS0110 {#spels0110}

`The object is already tracked with a different policy ({lifetime}, {visibility}). Call Untrack first to change it.`

- **発生条件**: すでに預けた対象を、違う `OwnedLifetime`・`OwnedVisibility` で預け直したとき（`1.3.0+`）。
- **原因**: 指定を黙って上書きすると、どちらが効くかが呼び出し順で決まってしまう。
- **直し方**: 指定を変えるときは、先に `Untrack` で外してから `Track` する。
- **よくある例**: 2 つの部品が同じ対象を、違う指定で預けた。

## 1.4.0 の追加

### SPELS0116 {#spels0116}

`{Scope}: Cleanup of an instance whose GameObject had already been destroyed failed. {exception}`

- **発生条件**: 個体の GameObject が先に破棄された後の後始末で例外が出たとき（警告のみ）。
- **原因**: `Release` などが、破棄済みの GameObject や部品に触れている。
- **直し方**: 後始末の処理で、破棄済みかどうかを確かめてから触る。原因の例外はメッセージの末尾にある。
- **よくある例**: シーンの切り替えで個体が先に壊れ、`Release` が `Transform` を触った。

### SPELS0117 {#spels0117}

`{Mold}: Cannot spawn because the Transform of the spawner has been destroyed.`

- **発生条件**: `Spawn` を呼んだ部品の `Transform` が、すでに破棄されているとき。
- **原因**: 生成先の表示親がない。
- **直し方**: 生成元が残っているうちに `Spawn` する。非同期の処理は `context.Lifetime.CancellationToken` で止める。
- **よくある例**: 破棄した画面の遅延処理が `Spawn` した。

### SPELS0118 {#spels0118}

`{Mold}: Prewarm cannot create more instances than the pool retains. Pass a count of {max} or less, or raise maxRetained.`

- **発生条件**: `Prewarm` の `count` が `maxRetained` を超えたとき。
- **原因**: 超えた分は待機させておけない。
- **直し方**: `count` を下げるか、`Inject` の `maxRetained` を上げる。
- **よくある例**: `maxRetained: 8` のプールに `Prewarm(16)` を呼んだ。

### SPELS0119 {#spels0119}

`{asset}: {count} components of {type} are not registered automatically, because the scope could not tell them apart.`

- **発生条件**: **Validate Molds** が、同じ型の部品が 2 つ以上ある Mold を見つけたとき（情報。誤りに数えない）。
- **原因**: 型だけでは区別できないので、自動登録しない。
- **直し方**: 参照する必要がなければそのままでよい。必要なら、部品の型を分けるか、`Register` を書く。
- **よくある例**: 同じ見た目の部品を 2 つ置いた。

### SPELS0120 {#spels0120}

`A Prefab already exists at the Mold path: {path}. Change it with MoldAuthoring.Edit.`

- **発生条件**: `MoldAuthoring.Create` のパスに Prefab があるとき。
- **原因**: 上書きしないために止める。
- **直し方**: 直すときは `Edit` を使う。
- **よくある例**: 作成のスクリプトを 2 回実行した。

### SPELS0121 {#spels0121}

`No Mold was found at {path}. Create it with MoldAuthoring.Create.`

- **発生条件**: `MoldAuthoring.Edit` などの対象がないとき。
- **原因**: パスの誤りか、まだ作っていない。
- **直し方**: Mold フォルダからのパス（拡張子なし）を確かめる。
- **よくある例**: `Assets/` から始まるパスを渡した。

### SPELS0122 {#spels0122}

`{Type}.{field} is not a serialized object reference. / {Type}.{field} cannot hold a {type}.`

- **発生条件**: `MoldAuthoring.SetReference` の項目が無い、または型が合わないとき。
- **原因**: Unity は合わない参照を黙って `null` にするので、先に止める。
- **直し方**: フィールド名（`[SerializeField]`）と、渡す型を確かめる。
- **よくある例**: フィールド名を変えた後、作成のスクリプトを直し忘れた。

### SPELS0123 {#spels0123}

`Unity could not save the Mold: {path}. See the Console. / {path}: {Type} cannot be saved in a Prefab. Put the class in a script file with the same name.`

- **発生条件**: 作成・編集した Mold を Unity が保存できないとき。
- **原因**: 部品のクラスが、同じ名前のファイルに無いことが多い。
- **直し方**: 1 ファイルに 1 クラスで、`Assets` の中に置く。
- **よくある例**: テストのクラスの中に部品を書いた。

### SPELS0124 {#spels0124}

`The script folder must be under Assets / A script already exists / A type with this name already exists / not a valid C# name / argument type`

- **発生条件**: Lifetime のスクリプトを生成できない指定のとき。
- **原因**: 既存のコードを上書きしないために、何も書かずに止める。
- **直し方**: クラス名、置き場所、引数の型を直す。すでに型があるなら `ExistingScopeType` で指定する。
- **よくある例**: 同じ Mold で生成を 2 回実行した。

## 1.5.0 の追加

### SPELS0125 {#spels0125}

`{name} is not a catalog generated by SPELs-DIecast.`

- **発生条件**: `MoldTestHost.WithCatalog` に、生成されたカタログではない `ScriptableObject` を渡したとき（`1.5.0+`）。
- **原因**: 引数の型は `ScriptableObject` なので、別のアセットも渡せてしまう。
- **直し方**: そのシーンの生成されたカタログ（`Catalog_*.asset`）を渡す。
- **よくある例**: 別の設定アセットを読み込んで渡した。

### SPELS0126 {#spels0126}

`{Type}: ComponentTestHost cannot set up Factories. Use MoldTestHost with a baked Mold.`

- **発生条件**: `ComponentTestHost` に渡した GameObject に、Factory を持つ部品（`ILifetimeSpawner`）があるとき（`1.5.0+`）。
- **原因**: Factory の組み立てには、事前生成した Mold の情報が要る。
- **直し方**: 事前生成した Mold を、`MoldTestHost` で生成して試す。
- **よくある例**: 敵を生成する部品を、そのまま `ComponentTestHost` に渡した。

### SPELS0127 {#spels0127}

`{Type} belongs to DIecast.Testing, which is only for tests and is not included in Player builds. Move this code to an Editor folder or to a test assembly (asmdef).`

- **発生条件**: ゲーム本体のコード（`Editor` フォルダでも asmdef でもないもの）が、`DIecast.Testing` の型を使ったとき（コンパイルエラー、`1.5.0+`）。
- **原因**: テストの補助は Player のビルドに含まれないので、そのままではビルドで失敗する。
- **直し方**: コードを `Editor` フォルダか、テスト用の asmdef に移す。`#if UNITY_EDITOR` で囲んでもエラーになる。
- **よくある例**: 動作確認用のコードを、部品のスクリプトに書いた。
