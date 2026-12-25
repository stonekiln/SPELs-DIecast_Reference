# SPELs-DIecast Reference Site

![SPELs-DIecast](docs/public/cover.png)

[`com.stonekiln.spels-diecast`](https://github.com/stonekiln/SPELs-DIecast)（`1.1+` / Unity 6 `6000.3+`）の公式技術リファレンスサイト（GitHub Pages: `https://stonekiln.github.io/SPELs-DIecast_Reference/`）の原稿・ビルド定義リポジトリです。

## 特徴

- **静的サイト基盤**: [VitePress](https://vitepress.dev/)（ローカル全文検索・日本語トークナイザ・Mermaid図描画・ダークモード対応）
- **日英切り替え対応（i18n）**:
  - `/` — 日本語リファレンス（全ページ）
  - `/en/` — 英語版。日本語版と同じページを 1 対 1 で用意しています（下記「日本語版と英語版の同期」）
- **AI・LLM 参照用単一テキスト出力**: ビルド時に日本語全10ページを統合した `llms-full.txt`（および目次 `llms.txt`）を `docs/public/` と配信ルート直下へ自動生成します。
- **自動検証（`scripts/verify-build.mjs`）**: ビルド成果物の全ページ存在確認、内部リンク・見出しアンカー切れ検査、`/SPELs-DIecast_Reference/` サブパス整合検査、廃止済み旧API混入検査を `npm run build` 内で自動実行します。

## 日本語版と英語版の同期（フォルノ決定 2026-12-17）

日本語版（`docs/*.md`）を変えるときは、**同じ PR で英語版（`docs/en/*.md`）も変えます。** 英語版は日本語版に全面的に合わせます（要約ではなく全文を訳します）。

- 対応: `docs/<ページ>.md` と `docs/en/<ページ>.md` が 1 対 1。ページを足すときは、両方を作り、共通ルート定義 [`docs/.vitepress/navigation.mjs`](docs/.vitepress/navigation.mjs)、`scripts/verify-build.mjs` の `requiredOutputs` にも足します。
- 構造を揃える: h2・h3 の数、コードブロックの数と順、Mermaid の数、`{#アンカー}` を、日英で同じにします。コード・API 名・ID・URL は訳しません。英語ページ内のリンクは `/en/...` を指します。
- 検査: `npm run build` の `verify-build` が、英語ページの欠落と、構造（h2・h3・コードブロック・Mermaid・アンカー）の食い違いを検出して失敗させます。文章の中身が合っているかは検査できないので、レビューで確かめます。
- 英語の表現に迷うときは、決めずにフォルノへ相談します。
- 図: 英語の文字は日本語より長くなりがちです。Mermaid の図は、本文の幅（約 590px）に収まるかをブラウザで確かめ、収まらなければラベルを短くします。参加者が 3 人以上の `sequenceDiagram` は使わず、`flowchart` にします。
- AI 向けの `llms-full.txt` は、日本語版だけから作ります。

### 用語表（日本語 → 英語）

| 日本語 | 英語 | 備考 |
|---|---|---|
| 個体 | instance（DI・Unity の文書で一般的な語） | 物理（Mold の GameObject 階層）と抽象（スコープ）が重なったもの |
| 物理 / 抽象 | physical / abstract | |
| イベント群 | `EventHub` | コードの名前をそのまま使い、英語では「event group」と訳さない（フォルノ決定 2026-12-17）。日本語の初出は「機能の窓口となるイベントのまとまり」と補足し、「契約」に近い概念と説明する |
| 使用期間 | usage lifetime（`UsageLifetime`） | コードの名前に合わせる |
| 貸出 / 1 回の貸出 | use / one use | 動作は start / end、プールは reuse / return to the pool。lend は使わない（Input の `InputMapLeases` は lease） |
| 配置 Mold | placed Mold | |
| 論理パス | logical path | |
| 事前生成 | pre-baking | コードの `MoldBaker` や「baked」と同じ意味で使う |
| スコープ | scope | |

## ナビゲーションの統一

ヘッダーのプルダウンとサイドバーは、日英共通の `docs/.vitepress/navigation.mjs` から生成します。本文末尾の前後ページリンクも VitePress がサイドバーを基に生成するため、ページの表示名・順序を別々に定義しません。ヘッダーのグループ見出しに限り、幅を抑える短縮名を同じ定義内で指定できます。ページ追加や分類変更はこの定義を更新してください。拡張連携には実装済みの機能だけを掲載します。PC ではヘッダーのサイドバー切替ボタンで左ナビゲーションを表示・非表示にできます。設定はブラウザーに保存され、モバイルの標準メニュー、検索順、前後ページリンクには影響しません。

## サイト更新日時・最新対応版（フォルノ決定 2026-12-25）

サイト本文・表示・ナビゲーション等を変更する PR では、日英共通の [`docs/.vitepress/reference-meta.json`](docs/.vitepress/reference-meta.json) を必ず確認・更新します。全リファレンスページの本文上部に、同じ値を各言語で表示します。

- `updatedAt`: サイトの内容・表示の最終更新日時。変更を確定するときに日本標準時（JST、ISO 8601 の `YYYY-MM-DDTHH:mm:00+09:00`）で更新します。PR を長く保留したり、マージ前に再修正したりした場合も、最終更新時点に合わせて更新します。ビルド時刻・閲覧時刻・個別ページの Git 更新日時ではありません。
- `latestSupportedVersion`: **このリファレンスの本文・導入手順・公開 API・移行案内が対応する最新の SPELs-DIecast パッケージ版**。本体の `package.json`・CHANGELOG・日英の解説を照合し、対応内容を更新したときだけ版を上げます。本体の新しい版が公開されただけでは自動的に上げません。表示・誤字の修正など、対応版に変更のない更新では値を維持します。
- PR レビューでは両方の値を確認し、`npm run build` で日英全ページの表示・日時・版の一致を検証します。日英別の値や表示用の別のハードコードは作りません。

## ローカル開発・ビルド

Node.js 22 以降が必要です。

```bash
# 依存パッケージのインストール
npm ci

# 開発サーバー起動（llms-full.txt 生成 + HMR プレビュー）
npm run docs:dev

# 本番ビルド + リンク切れ・規約検証
npm run build
```

## GitHub Pages 自動公開設定

初回のみ、GitHub リポジトリの **Settings > Pages > Build and deployment > Source** を **`GitHub Actions`** に設定してください。`main` ブランチへの push 時に [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) が実行され、`https://stonekiln.github.io/SPELs-DIecast_Reference/` へ自動デプロイされます。

## ライセンス

MIT License（[stonekiln/SPELs-DIecast](https://github.com/stonekiln/SPELs-DIecast) に準拠）
