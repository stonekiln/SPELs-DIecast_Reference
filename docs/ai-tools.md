---
title: AI Tools（AI 開発の支援）
description: AI エージェントなど画面を見られないツールが、Mold の中身を読み、作り、検査するための機能。JSON の書き出し、指示ファイルへの Mold の一覧、同梱の雛形、画面なしの実行。
---

# AI Tools（AI 開発の支援）

AI コーディングエージェントのように Unity の画面を見られないツールが、`Mold` の中身を読み、作り、検査できるようにする機能です。追加のパッケージは要りません。SPELs-DIecast は AI サービスと通信せず、ファイルの書き出しと Editor の API を提供するだけなので、エージェントの種類は問いません。

::: info 既定の状態と確認の範囲
- AI 向けの出力は**既定で off** です。off の間は、出力のファイルを作らず、保存のたびの検査もしません。
- これらの機能で、AI エージェントの作業がどれだけ速く正確になるかは**測っていません**。
:::

## 1. できること {#overview}

「有効化」の欄が「必要」のものは、[`ai.enabled`](#enable) を on にすると使えます。

| やりたいこと | 使うもの | 有効化 | 版 |
|---|---|---|---|
| Prefab の YAML を読まずに中身を調べる | [Export AI description](#description) | 必要 | `1.2.0+` |
| 指示ファイルに `Mold` の一覧を保つ | [Update AI context file](#context-file) | 必要 | `1.4.0+` |
| 文書と指示の雛形をプロジェクトに置く | [Export AI docs](#docs) | 必要 | `1.2.0+` |
| 保存した直後に壊れた参照を知る | [保存のたびの検査](#validate) | 必要 | `1.2.0+` |
| プロジェクト全体を検査する | [Validate Molds](#validate) | 不要 | `1.2.0+` |
| `Mold` をコードから作る・直す | [`MoldAuthoring`](#authoring) | 不要 | `1.4.0+` |
| 実行中の状態を文字で読む | [`LifetimeStatistics`](#runtime) | 不要 | `1.4.0+` |

## 2. 有効にする {#enable}

**Edit > Project Settings > SPELs-DIecast** の **AI support** で **Enable** を on にします。画面を使わない場合は、`ProjectSettings/SPELs-DIecast.json` に書きます。

```json
{
  "ai.enabled": true,
  "ai.exportOnBake": true,
  "ai.contextFile": "AGENTS.md"
}
```

| キー | 画面の欄 | 既定 | 内容 |
|---|---|---|---|
| `ai.enabled` | Enable | `false` | AI 向けの出力と、保存のたびの検査を有効にする |
| `ai.exportOnBake` | Export on every rebuild | `false` | 事前生成のたび（**Rebuild open scenes** や Play の開始など）に、書き出しも更新する。Player のビルドでは書き出さない |
| `ai.outputRoot` | Output folder | `<generatedRoot>/ai` | 書き出す先。`generatedRoot` の既定は `Assets/SPELs-DIecast/Generated` |
| `ai.contextFile` | Context file | なし | `Mold` の一覧を書き込む指示ファイル（プロジェクトのルートからの相対パス） |

## 3. Mold とシーンの内容を書き出す {#description}

**SPELs-DIecast > Export AI description**（画面なしでは `MoldBatch.Export`）で、次の JSON を書き出します。

```
<ai.outputRoot>/
  index.json                 一覧
  molds/<Mold のパス>.json    Mold 1 つの中身
  scenes/<シーンのパス>.json  Mold を置いたシーンの中身
```

`index.json` は小さく、読む側は必要な `Mold` のファイルだけを開けます。

```json
{
  "schemaVersion": 1,
  "kind": "index",
  "packageVersion": "1.5.0",
  "prefabRoot": "Assets/DIecastMolds",
  "generatedRoot": "Assets/SPELs-DIecast/Generated",
  "molds": [
    { "path": "UI/Popup", "scopeType": "Game.PopupLifetime", "arguments": [], "file": "molds/UI/Popup.json" }
  ],
  "scenes": [
    { "path": "Assets/Scenes/Main.unity", "file": "scenes/Scenes/Main.json" }
  ]
}
```

| ファイル | 入っている内容 |
|---|---|
| `molds/*.json` | 資産パスと GUID、事前生成の有無、スコープ型、引数の型、`Factory` の欄と生成先の `Mold`、使うイベントの口、階層・部品・保存された値 |
| `scenes/*.json` | 置いた `Mold` の位置・親・未設定の引数・中身と、シーンの部品が持つ `Factory` |

値の読み方は次のとおりです。

- 参照の欄は、空（`"reference": "none"`）、参照先が消えた（`"missing"`）、資産（`"asset"`）、同じ階層内（`"scene"`）を区別します。
- **文字列は中身を出さず、長さだけ**を出します。数値・真偽値・列挙・ベクトルなどは、そのまま出ます。
- 長い配列は先頭の 16 件まで、入れ子は 4 段までで、省いたことが分かるように書きます。
- 日時は入れません。元の資産が変わったかは `sourceHash` で分かります。
- 無くなった `Mold` のファイルは、次の書き出しで消します。消すのは、`index.json` に載せたファイルだけです。

::: warning 外部の AI サービスに渡すとき
資産のパス、オブジェクトと型の名前、数値などは出力に含まれます。外へ出せない情報が無いかを確認してから渡してください。
:::

## 4. 指示ファイルに Mold の一覧を書く {#context-file}

`ai.contextFile` に `AGENTS.md` などを指定し、そのファイルの一覧を置きたい場所に、次の 2 行を書きます。

```
<!-- spels:begin -->
<!-- spels:end -->
```

SPELs-DIecast が書き換えるのは、この 2 行の**間だけ**です。2 行が無いファイルや、無いファイルには書きません。中身は、`Mold` のフォルダ、検査のコマンド、`MoldAuthoring` を使うという注意と、`Mold` ごとのスコープ型と引数の表です。一覧が長く 200 行を超える場合は、表の代わりに `index.json` を案内します。

更新されるのは、**SPELs-DIecast > Update AI context file**、`MoldBatch.Export`、事前生成のたびです。

## 5. 文書と指示の雛形を置く {#docs}

**SPELs-DIecast > Export AI docs** は、パッケージに同梱した文書を `<ai.outputRoot>/docs` にコピーします。パッケージの実体は `Library` の下にあって版ごとに場所が変わるので、指示ファイルから参照できる固定の場所を作るためです。

| コピー先 | 内容 |
|---|---|
| `docs/ja`・`docs/en` | 契約の要約（`Contract.md`。1 回の使用の順序、間違えやすい点、API の署名）、作り方とテスト（`Authoring.md`）など |
| `docs/ai/AGENTS.template.md` | 指示ファイル（`AGENTS.md`、`CLAUDE.md` など）に貼る文章。パスは、このプロジェクトの設定に置き換わる |
| `docs/ai/llms.txt` | 文書への案内 |

このリファレンスサイト全体を 1 つのテキストで渡したい場合は、[llms-full.txt](https://stonekiln.github.io/SPELs-DIecast_Reference/llms-full.txt)（日本語のみ）を使います。

## 6. 検査する {#validate}

**SPELs-DIecast > Validate Molds** は、何も変えずに全 `Mold` とビルドに入るシーンを検査します。画面なしでは次のように実行します。

```
Unity -batchmode -nographics -projectPath . -executeMethod DIecast.Editor.MoldBatch.Validate -spelsReport Logs/spels.json
```

終了コードは 0（誤りなし）・2（検査で誤り）・3（検査そのものが失敗）です。自分で終了するので `-quit` は付けません。同じプロジェクトを Editor で開いている間は、Unity が 2 つ目を起動できないので実行できません。

`-spelsReport` の JSON は、指摘ごとに `id`、`severity`、`asset`、`component`、`message`、`next`（次にすること）、`url`（解説ページ）を持ちます。エージェントは `next` に従って直し、もう一度実行できます。

`ai.enabled` が on のときは、Prefab やシーンを保存した直後にも、保存した資産だけを検査して、誤りを Console に出します。

::: warning 検査で見つからないもの
手で書いた `Register` の書き忘れは、静的には見つかりません。実行すると [`SPELS0025`](/errors#spels0025) や [`SPELS0111`](/errors#spels0111) で分かります。
:::

## 7. コードから Mold を作る {#authoring}

`DIecast.Editor.MoldAuthoring` を使うと、Prefab の YAML を書かずに、部品の追加、参照の設定、事前生成までを 1 回の保存で行えます。`Plan` は、何も保存せずに、起こる変更と止まる理由を返します。使い方は [コードから Mold を作る](/prefabs-and-molds#authoring) を参照してください。テストで生成して確かめる道具は [テストで生成する](/prefabs-and-molds#testing) にあります。

## 8. 実行中の状態を読む {#runtime}

`DIecast.Lifetimes.LifetimeStatistics.Describe()` は、今あるスコープの木、状態、プールの使用中と待機中の数を文字列で返します。`DescribeJson()` は同じ内容の JSON です。テストの出力やログに書けば、画面を見ずに状態を確認できます。数えるのは Editor と Development Build だけで、イベントの履歴は持ちません。

```csharp
Debug.Log(LifetimeStatistics.Describe());
```

## 9. エージェントに作業させる手順の例 {#workflow}

1. **AI support** を on にし、**Export on every rebuild** と **Context file** を設定する。
2. **Export AI docs** を実行し、`docs/ai/AGENTS.template.md` の内容を指示ファイルに貼る。指示ファイルに `<!-- spels:begin -->` と `<!-- spels:end -->` を足す。
3. エージェントは、`index.json` で `Mold` を探し、必要な `molds/*.json` だけを読む。
4. `Mold` の変更は `MoldAuthoring` で行う。
5. `MoldBatch.Validate` を実行し、終了コードが 2 なら `next` に従って直す。
