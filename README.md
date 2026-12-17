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

- 対応: `docs/<ページ>.md` と `docs/en/<ページ>.md` が 1 対 1。ページを足すときは、両方を作り、`docs/.vitepress/config.mts` の日本語と英語のナビ・サイドバー、`scripts/verify-build.mjs` の `requiredOutputs` にも足します。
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
