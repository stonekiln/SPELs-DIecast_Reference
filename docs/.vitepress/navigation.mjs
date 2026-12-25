// One bilingual route list drives the header, sidebar and VitePress's
// sidebar-derived previous/next footer. Keep the route order shared by both locales.
const groups = [
  {
    ja: 'はじめに', en: 'Introduction',
    pages: [
      ['/', '全体像', 'Overview'],
      ['/introduction', '事前知識と設計思想', 'Background and Design Idea'],
      ['/getting-started', '導入手順', 'Installation'],
      ['/concepts', '中核概念', 'Core Concepts'],
    ],
  },
  {
    ja: '4つの機能群（SPEL）', en: 'The Four Pillars (SPEL)',
    headerJa: '4つの機能群', headerEn: 'The Four Pillars',
    pages: [
      ['/scopes', 'Scopes & Ownership', 'Scopes & Ownership'],
      ['/prefabs-and-molds', 'Prefabs, Molds & Preview', 'Prefabs, Molds & Preview'],
      ['/events', 'Events & EventHub', 'Events & EventHub'],
      ['/lifetimes-and-pooling', 'Lifetimes & Pooling', 'Lifetimes & Pooling'],
    ],
  },
  {
    ja: '拡張連携', en: 'Integrations',
    // AI development will be added when the feature is implemented.
    pages: [
      ['/input-system', 'Input System Integration', 'Input System Integration'],
    ],
  },
  {
    ja: '検証・リファレンス', en: 'Validation & Reference',
    headerJa: 'リファレンス', headerEn: 'Reference',
    pages: [
      ['/diagnostics', 'Diagnostics & Guards', 'Diagnostics & Guards'],
      ['/errors', 'Error Reference（エラー解説）', 'Error Reference'],
      ['/api-and-changelog', 'Public API & Migration', 'Public API & Migration'],
      ['/legacy', 'Legacy（1.0.0 より前）', 'Legacy (before 1.0.0)'],
    ],
  },
];

export function referenceNavigation(locale, placement = 'sidebar') {
  const en = locale === 'en';
  return groups.map(group => ({
    text: placement === 'header'
      ? (en ? group.headerEn ?? group.en : group.headerJa ?? group.ja)
      : (en ? group.en : group.ja),
    items: group.pages.map(([route, jaLabel, enLabel]) => ({
      text: en ? enLabel : jaLabel,
      link: en ? '/en' + route : route,
    })),
  }));
}
