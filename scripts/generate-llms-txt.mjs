import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const docsDir = path.join(rootDir, 'docs');
const publicDir = path.join(docsDir, 'public');
export const AI_CONTEXT_DIR = path.join(rootDir, 'ai-context');

export const JA_PAGES = [
  { id: 'G-01', route: '/', file: 'index.md', title: 'Overview（概要・全体アーキテクチャ）' },
  { id: 'G-02', route: '/getting-started', file: 'getting-started.md', title: 'Getting Started（導入と最小構成）' },
  { id: 'G-03', route: '/concepts', file: 'concepts.md', title: 'Core Concepts（中核概念と設計思想）' },
  { id: 'G-04', route: '/scopes', file: 'scopes.md', title: 'Scopes & Ownership（個体DIスコープと破棄責任）' },
  { id: 'G-05', route: '/prefabs-and-molds', file: 'prefabs-and-molds.md', title: 'Prefabs, Molds & Preview（Mold・Factory・表示プレビュー）' },
  { id: 'G-06', route: '/events', file: 'events.md', title: 'Events & EventHub（型付きイベント通信とHub検査）' },
  { id: 'G-07', route: '/lifetimes-and-pooling', file: 'lifetimes-and-pooling.md', title: 'Lifetimes & Pooling（段階同期ライフサイクルと再利用）' },
  { id: 'G-08', route: '/input-system', file: 'input-system.md', title: 'Input System Integration（新Input System連携）' },
  { id: 'G-09', route: '/diagnostics', file: 'diagnostics.md', title: 'Diagnostics & Guards（事前生成・静的検査・エラー対処）' },
  { id: 'G-10', route: '/api-and-changelog', file: 'api-and-changelog.md', title: 'Public API & Migration（公開API一覧・変更履歴・移行ガイド）' },
  { id: 'G-11', route: '/ai-tools', file: 'ai-tools.md', title: 'AI Tools（AI 開発の支援）' },
];

function stripFrontmatter(raw) {
  const normalized = raw.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return normalized.trim();
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) {
    return normalized.trim();
  }
  return normalized.slice(endIdx + 5).trim();
}

function stripHtmlComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, '').trim();
}

/**
 * VitePress 非公開の ai-context/ 配下から AI 向け補足ファイルを収集する。
 * - README.md および '_' で始まるファイルは管理用・テンプレート扱いとして除外
 * - frontmatter と HTML コメントを除いた実質本文が空のファイルはノイズ防止のため除外
 */
export function loadAiContextEntries() {
  if (!fs.existsSync(AI_CONTEXT_DIR)) {
    return [];
  }
  const entries = [];
  const names = fs
    .readdirSync(AI_CONTEXT_DIR, { withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => d.name)
    .filter((name) => (name.endsWith('.md') || name.endsWith('.txt')) && name.toLowerCase() !== 'readme.md' && !name.startsWith('_'))
    .sort((a, b) => a.localeCompare(b, 'en'));

  for (const name of names) {
    const filePath = path.join(AI_CONTEXT_DIR, name);
    const raw = fs.readFileSync(filePath, 'utf8');
    const body = stripFrontmatter(raw);
    const effective = stripHtmlComments(body);
    if (!effective) {
      continue;
    }
    const headingMatch = effective.match(/^#\s+(.+)$/m);
    const title = headingMatch ? headingMatch[1].trim() : name;
    entries.push({ name, filePath, title, body: effective });
  }
  return entries;
}

function main() {
  fs.mkdirSync(publicDir, { recursive: true });

  const baseUrl = 'https://stonekiln.github.io/SPELs-DIecast_Reference';
  const sections = [];

  for (const page of JA_PAGES) {
    const filePath = path.join(docsDir, page.file);
    if (!fs.existsSync(filePath)) {
      throw new Error(`Missing canonical Japanese page: ${filePath}`);
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const body = stripFrontmatter(raw);
    sections.push(
      [
        '================================================================================',
        `[${page.id}] ${page.title}`,
        `Route: ${page.route}`,
        `URL: ${baseUrl}${page.route === '/' ? '/' : page.route}`,
        '================================================================================',
        '',
        body,
      ].join('\n')
    );
  }

  const aiEntries = loadAiContextEntries();
  for (const [idx, entry] of aiEntries.entries()) {
    const id = `AI-${String(idx + 1).padStart(2, '0')}`;
    sections.push(
      [
        '================================================================================',
        `[${id}] ${entry.title}`,
        `Source: ai-context/${entry.name} (llms-full.txt only / excluded from site HTML & search)`,
        '================================================================================',
        '',
        entry.body,
      ].join('\n')
    );
  }

  const tocLines = [
    `## 収録ページ目次（G-01 〜 ${JA_PAGES.at(-1).id}）`,
    ...JA_PAGES.map((p) => `- \`${p.id}\` \`${p.route}\` — ${p.title}`),
  ];
  if (aiEntries.length > 0) {
    tocLines.push('', '## AI向け補足コンテキスト（HTML・サイト内検索の対象外 / llms-full.txt 専用）');
    aiEntries.forEach((entry, idx) => {
      const id = `AI-${String(idx + 1).padStart(2, '0')}`;
      tocLines.push(`- \`${id}\` \`ai-context/${entry.name}\` — ${entry.title}`);
    });
  }

  const header = [
    '# SPELs-DIecast リファレンス（日本語全ページ統合版 / llms-full.txt）',
    '',
    '- Package: `com.stonekiln.spels-diecast` (`1.5+`, OpenUPM)',
    '- Target Unity: `Unity 6 (6000.3+)`',
    '- Dependencies: `jp.hadashikick.vcontainer: 1.19.0`, `org.nuget.r3: 1.3.1`, `com.unity.modules.ui: 1.0.0` (`com.cysharp.r3` optional)',
    '- Repository: https://github.com/stonekiln/SPELs-DIecast',
    `- Reference Site: ${baseUrl}/`,
    '- License: MIT',
    '',
    ...tocLines,
    '',
  ].join('\n');

  const fullText = `${header}\n${sections.join('\n\n')}\n`;
  fs.writeFileSync(path.join(publicDir, 'llms-full.txt'), fullText, 'utf8');

  const indexText = [
    '# SPELs-DIecast',
    '',
    '> Unity 6 (6000.3+) 向け、VContainer + R3 ベースの個体スコープ（Scopes）・抽象化プレハブ事前生成（Prefabs/Mold）・型付きイベント通信（Events）・貸出期間寿命とプーリング（Lifetimes）統合フレームワーク（`com.stonekiln.spels-diecast` 1.5+）。',
    '',
    `- [Full Japanese Reference (llms-full.txt)](${baseUrl}/llms-full.txt): 日本語リファレンス全${JA_PAGES.length}ページ（G-01〜${JA_PAGES.at(-1).id}）の単一結合テキスト`,
    '',
    '## Pages (Japanese)',
    ...JA_PAGES.map((p) => `- [${p.id}: ${p.title}](${baseUrl}${p.route === '/' ? '/' : p.route})`),
    '',
  ].join('\n');
  fs.writeFileSync(path.join(publicDir, 'llms.txt'), indexText, 'utf8');

  console.log(
    `[generate-llms-txt] Generated docs/public/llms-full.txt (${Buffer.byteLength(fullText, 'utf8')} bytes, ai-context=${aiEntries.length}) and docs/public/llms.txt`
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
