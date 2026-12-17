# SPELs-DIecast Reference Site

![SPELs-DIecast](docs/public/cover.png)

[`com.stonekiln.spels-diecast`](https://github.com/stonekiln/SPELs-DIecast)（`1.1+` / Unity 6 `6000.3+`）の公式技術リファレンスサイト（GitHub Pages: `https://stonekiln.github.io/SPELs-DIecast_Reference/`）の原稿・ビルド定義リポジトリです。

## 特徴

- **静的サイト基盤**: [VitePress](https://vitepress.dev/)（ローカル全文検索・日本語トークナイザ・Mermaid図描画・ダークモード対応）
- **日英切り替え対応（i18n）**:
  - `/` — 日本語リファレンス（`G-01`〜`G-10` 全10ページ）
  - `/en/` — 英語版エントリポイント（順次翻訳予定）
- **AI・LLM 参照用単一テキスト出力**: ビルド時に日本語全10ページを統合した `llms-full.txt`（および目次 `llms.txt`）を `docs/public/` と配信ルート直下へ自動生成します。
- **自動検証（`scripts/verify-build.mjs`）**: ビルド成果物の全ページ存在確認、内部リンク・見出しアンカー切れ検査、`/SPELs-DIecast_Reference/` サブパス整合検査、廃止済み旧API混入検査を `npm run build` 内で自動実行します。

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
