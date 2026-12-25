// VitePress inserts sections for each page in document order. MiniSearch's
// serialized documentIds preserve that insertion order (checked against built
// HTML headings by verify-build). Page order itself comes from the live sidebar.
const documentRanks = new WeakMap();

export function normalizeSearchPage(value, base = '/') {
  let pathname = new URL(value, 'https://search.invalid/').pathname;
  try { pathname = decodeURIComponent(pathname); } catch { /* keep encoded path */ }
  const prefix = base.replace(/\/$/, '');
  if (prefix && (pathname === prefix || pathname.startsWith(prefix + '/'))) {
    pathname = pathname.slice(prefix.length);
  }
  return pathname.replace(/(?:\/index)?\.html$/, '').replace(/\/$/, '') || '/';
}

export function sidebarPageOrder(sidebar, base = '/') {
  const ranks = new Map();
  const visit = (items) => {
    for (const item of items ?? []) {
      if (item.link && !/^(?:[a-z]+:|\/\/)/i.test(item.link)) {
        const page = normalizeSearchPage(item.link, base);
        if (!ranks.has(page)) ranks.set(page, ranks.size);
      }
      visit(item.items);
    }
  };
  if (Array.isArray(sidebar)) visit(sidebar);
  else if (sidebar) for (const group of Object.values(sidebar)) visit(Array.isArray(group) ? group : group.items);
  return ranks;
}

export function orderedSearchResults(index, query, sidebar, base = '/', order = 'page') {
  if (!query.trim()) return [];
  const hits = index.search(query);
  // MiniSearch already returns all matches in descending relevance score.
  if (order === 'relevance') return hits;
  let sectionRanks = documentRanks.get(index);
  if (!sectionRanks) {
    // Cache once per loaded locale index, not once per keystroke.
    sectionRanks = new Map(Object.values(index.toJSON().documentIds).map((id, i) => [id, i]));
    documentRanks.set(index, sectionRanks);
  }
  const pages = sidebarPageOrder(sidebar, base);
  const pageOf = (hit) => normalizeSearchPage(hit.id, base);
  const rankOf = (hit) => pages.get(pageOf(hit)) ?? Number.MAX_SAFE_INTEGER;
  return hits.sort((a, b) =>
    rankOf(a) - rankOf(b) ||
    pageOf(a).localeCompare(pageOf(b)) ||
    (sectionRanks.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
      (sectionRanks.get(b.id) ?? Number.MAX_SAFE_INTEGER) ||
    String(a.id).localeCompare(String(b.id)));
}
