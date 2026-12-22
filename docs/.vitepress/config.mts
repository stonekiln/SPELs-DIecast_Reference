import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitepress';

const BASE = '/SPELs-DIecast_Reference/';
const SITE_ORIGIN = 'https://stonekiln.github.io';

// Keep the stock VitePress Details dialog and its UX, replacing only its
// hard-coded top-16 score ordering. Fail explicitly if upstream changes the
// targeted implementation rather than silently reintroducing the limit.
const detailSearchLimits = /results\.value\s*=\s*index\s*\.search\(filterTextValue\)\s*\.slice\(0,\s*16\)/;


export default defineConfig({
  base: BASE,
  cleanUrls: true,
  lastUpdated: true,
  title: 'SPELs-DIecast',
  description: 'Unity 6 (6000.3+) 向け 個体DIスコープ・Mold事前生成・型付きイベント・プーリング統合フレームワーク 公式リファレンス',

  vite: {
    plugins: [{
      name: 'diecast:full-ordered-detail-search',
      enforce: 'pre',
      transform(code, id) {
        if (!id.replace(/\\\\/g, '/').endsWith('/VPLocalSearchBox.vue')) return;
        if (!detailSearchLimits.test(code) || !code.includes('<script lang="ts" setup>')) {
          throw new Error('VitePress local search changed: update the ordered Details integration.');
        }
        return code
          .replace('<script lang="ts" setup>', '<script lang="ts" setup>\nimport { orderedSearchResults } from "@diecastSearchOrder"')
          .replace(detailSearchLimits, 'results.value = orderedSearchResults(index, filterTextValue, theme.value.sidebar, vitePressData.site.value.base)');
      },
    }],
    resolve: {
      alias: [
        {
          find: '@diecastSearchOrder',
          replacement: fileURLToPath(new URL('./theme/searchOrder.mjs', import.meta.url)),
        },
        {
          find: /^.*\/VPNavBarSearch\.vue$/,
          replacement: fileURLToPath(
            new URL('./theme/CustomNavBarSearch.vue', import.meta.url)
          ),
        },
      ],
    },
  },

  head: [
    // 画像は docs/public に置く。head の href には base が自動で付かないため BASE を足す。
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${BASE}favicon.svg` }],
    ['link', { rel: 'apple-touch-icon', href: `${BASE}apple-touch-icon.png` }],
    ['meta', { name: 'theme-color', content: '#14202e' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:title', content: 'SPELs-DIecast Reference (1.1+)' }],
    [
      'meta',
      {
        property: 'og:description',
        content:
          'com.stonekiln.spels-diecast (1.1+) 公式技術リファレンス — Scopes / Prefabs / Events / Lifetimes',
      },
    ],
    // 共有時のカード画像(OGP)。クローラは絶対 URL を要求する。
    ['meta', { property: 'og:image', content: `${SITE_ORIGIN}${BASE}cover.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '600' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: `${SITE_ORIGIN}${BASE}cover.png` }],
  ],

  markdown: {
    lineNumbers: false,
    config(md) {
      const defaultFence = md.renderer.rules.fence!.bind(md.renderer.rules);
      md.renderer.rules.fence = (tokens, idx, options, env, self) => {
        const token = tokens[idx];
        if (token.info.trim() === 'mermaid') {
          const encoded = encodeURIComponent(token.content);
          return `<MermaidDiagram code="${encoded}" />`;
        }
        return defaultFence(tokens, idx, options, env, self);
      };
    },
  },

  themeConfig: {
    // 日本語（/）と英語（/en/）は全ページ 1 対 1 で用意している。
    // i18nRouting: true で、上部の言語切り替えが同じページの対応する言語版へ移る。
    i18nRouting: true,

    // ナビバーの左上のアイコン(docs/public/favicon.svg)。VitePress が base を付ける。
    logo: '/favicon.svg',

    socialLinks: [
      { icon: 'github', link: 'https://github.com/stonekiln/SPELs-DIecast' },
    ],

    search: {
      provider: 'local',
      options: {
        detailedView: true,
        miniSearch: {
          // VitePress 1.6 は miniSearch 配下の関数を `_vp-fn_` でシリアライズし、
          // クライアント側で `new Function` により復元する。そのため外部スコープの
          // 定数・関数を一切参照しない自己完結関数として記述すること。
          options: {
            tokenize: (text: string, fieldName?: string): string[] => {
              const splitRe = /[\n\r\p{Z}\p{P}]+/u;
              const rawTokens = text.split(splitRe).filter(Boolean);
              if (!fieldName) {
                return rawTokens;
              }
              const cjkRunRe = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々〆ヵヶｰ]+/gu;
              const maxSuffixLen = 24;
              const out: string[] = [];
              for (const token of rawTokens) {
                const terms = new Set<string>([token]);
                for (const part of token.split(cjkRunRe)) {
                  if (part) {
                    terms.add(part);
                  }
                }
                for (const match of token.matchAll(cjkRunRe)) {
                  const run = match[0];
                  for (let i = 0; i < run.length; i += 1) {
                    terms.add(run.slice(i, i + maxSuffixLen));
                  }
                }
                out.push(...terms);
              }
              return out;
            },
            processTerm: (term: string): string => term.normalize('NFC').toLowerCase(),
          },
          searchOptions: {
            tokenize: (text: string): string[] => text.split(/[\n\r\p{Z}\p{P}]+/u).filter(Boolean),
            processTerm: (term: string): string => term.normalize('NFC').toLowerCase(),
          },
        },
        locales: {
          root: {
            translations: {
              button: {
                buttonText: '検索',
                buttonAriaLabel: 'リファレンスを検索',
              },
              modal: {
                displayDetails: '詳細リストを表示',
                resetButtonTitle: '検索語をクリア',
                backButtonTitle: '閉じる',
                noResultsText: '該当する項目が見つかりませんでした',
                footer: {
                  selectText: '移動',
                  selectKeyAriaLabel: 'Enter',
                  navigateText: '選択',
                  navigateUpKeyAriaLabel: '上矢印',
                  navigateDownKeyAriaLabel: '下矢印',
                  closeText: '閉じる',
                  closeKeyAriaLabel: 'Esc',
                },
              },
            },
          },
        },
      },
    },
  },

  locales: {
    root: {
      label: '日本語',
      lang: 'ja',
      title: 'SPELs-DIecast',
      description:
        'Unity 6 (6000.3+) 向け 個体DIスコープ・Mold事前生成・型付きイベント・プーリング統合フレームワーク (1.1+)',
      themeConfig: {
        nav: [
          { text: '概要', link: '/' },
          { text: 'はじめに', link: '/introduction' },
          { text: '導入', link: '/getting-started' },
          { text: '概念', link: '/concepts' },
          {
            text: '機能ガイド',
            items: [
              { text: 'Scopes & Ownership', link: '/scopes' },
              { text: 'Prefabs, Molds & Preview', link: '/prefabs-and-molds' },
              { text: 'Events & EventHub', link: '/events' },
              { text: 'Lifetimes & Pooling', link: '/lifetimes-and-pooling' },
              { text: 'Input System Integration', link: '/input-system' },
            ],
          },
          {
            text: 'リファレンス',
            items: [
              { text: '診断・ガード（Diagnostics）', link: '/diagnostics' },
              { text: 'エラー解説（Error Reference）', link: '/errors' },
              { text: 'API・移行（Public API）', link: '/api-and-changelog' },
              { text: 'Legacy（1.0.0 より前）', link: '/legacy' },
            ],
          },
        ],
        sidebar: [
          {
            text: 'はじめに',
            items: [
              { text: 'Overview（全体像）', link: '/' },
              { text: 'はじめに（事前知識と設計思想）', link: '/introduction' },
              { text: 'Getting Started（導入手順）', link: '/getting-started' },
              { text: 'Core Concepts（中核概念）', link: '/concepts' },
            ],
          },
          {
            text: '4つの機能群（SPEL）',
            items: [
              { text: 'Scopes & Ownership', link: '/scopes' },
              { text: 'Prefabs, Molds & Preview', link: '/prefabs-and-molds' },
              { text: 'Events & EventHub', link: '/events' },
              { text: 'Lifetimes & Pooling', link: '/lifetimes-and-pooling' },
            ],
          },
          {
            text: '拡張連携・検証・リファレンス',
            items: [
              { text: 'Input System Integration', link: '/input-system' },
              { text: 'Diagnostics & Guards', link: '/diagnostics' },
              { text: 'Error Reference（エラー解説）', link: '/errors' },
              { text: 'Public API & Migration', link: '/api-and-changelog' },
              { text: 'Legacy（1.0.0 より前）', link: '/legacy' },
            ],
          },
        ],
        outline: {
          level: [2, 3],
          label: 'このページの目次',
        },
        docFooter: {
          prev: '前のページ',
          next: '次のページ',
        },
        darkModeSwitchLabel: '外観モード',
        lightModeSwitchTitle: 'ライトモードへ切り替え',
        darkModeSwitchTitle: 'ダークモードへ切り替え',
        sidebarMenuLabel: 'メニュー',
        returnToTopLabel: 'ページ先頭へ戻る',
        langMenuLabel: '言語を切り替え',
        footer: {
          message: `Released under the MIT License — com.stonekiln.spels-diecast (1.1+) · AI向けテキスト: <a href="${BASE}llms-full.txt" target="_blank" rel="noopener">llms-full.txt</a> / <a href="${BASE}llms.txt" target="_blank" rel="noopener">llms.txt</a>`,
          copyright: 'Copyright © stonekiln',
        },
      },
    },
    en: {
      label: 'English',
      lang: 'en',
      link: '/en/',
      title: 'SPELs-DIecast',
      description:
        'Scoped DI, Pre-Baked Mold Prefabs, Typed Event Communication, and Lifecycle Pooling Framework for Unity 6 (6000.3+)',
      themeConfig: {
        nav: [
          { text: 'Overview', link: '/en/' },
          { text: 'Introduction', link: '/en/introduction' },
          { text: 'Install', link: '/en/getting-started' },
          { text: 'Concepts', link: '/en/concepts' },
          {
            text: 'Feature Guides',
            items: [
              { text: 'Scopes & Ownership', link: '/en/scopes' },
              { text: 'Prefabs, Molds & Preview', link: '/en/prefabs-and-molds' },
              { text: 'Events & EventHub', link: '/en/events' },
              { text: 'Lifetimes & Pooling', link: '/en/lifetimes-and-pooling' },
              { text: 'Input System Integration', link: '/en/input-system' },
            ],
          },
          {
            text: 'Reference',
            items: [
              { text: 'Diagnostics & Guards', link: '/en/diagnostics' },
              { text: 'Error Reference', link: '/en/errors' },
              { text: 'Public API & Migration', link: '/en/api-and-changelog' },
              { text: 'Legacy (before 1.0.0)', link: '/en/legacy' },
            ],
          },
        ],
        sidebar: [
          {
            text: 'Getting Started',
            items: [
              { text: 'Overview', link: '/en/' },
              { text: 'Introduction (Background and Design Idea)', link: '/en/introduction' },
              { text: 'Getting Started (Install and Sample)', link: '/en/getting-started' },
              { text: 'Core Concepts', link: '/en/concepts' },
            ],
          },
          {
            text: 'The Four Pillars (SPEL)',
            items: [
              { text: 'Scopes & Ownership', link: '/en/scopes' },
              { text: 'Prefabs, Molds & Preview', link: '/en/prefabs-and-molds' },
              { text: 'Events & EventHub', link: '/en/events' },
              { text: 'Lifetimes & Pooling', link: '/en/lifetimes-and-pooling' },
            ],
          },
          {
            text: 'Integration, Validation, Reference',
            items: [
              { text: 'Input System Integration', link: '/en/input-system' },
              { text: 'Diagnostics & Guards', link: '/en/diagnostics' },
              { text: 'Error Reference', link: '/en/errors' },
              { text: 'Public API & Migration', link: '/en/api-and-changelog' },
              { text: 'Legacy (before 1.0.0)', link: '/en/legacy' },
            ],
          },
        ],
        outline: {
          level: [2, 3],
          label: 'On this page',
        },
        langMenuLabel: 'Change language',
        docFooter: { prev: 'Previous page', next: 'Next page' },
        footer: {
          message: `Released under the MIT License — com.stonekiln.spels-diecast (1.1+) · For AI / LLMs: <a href="${BASE}llms-full.txt" target="_blank" rel="noopener">llms-full.txt (JA)</a> / <a href="${BASE}llms.txt" target="_blank" rel="noopener">llms.txt</a>`,
          copyright: 'Copyright © stonekiln',
        },
      },
    },
  },
});
