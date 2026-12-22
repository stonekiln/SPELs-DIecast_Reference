/**
 * Browser-native text highlights do not mutate the Vue-rendered document.
 * Keep the regular and selected-section ranges separate for visual priority.
 */
const normalName = 'diecast-search-match';
const activeName = 'diecast-search-active';
const headings = 'h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]';
const excluded = 'script,style,svg,button,input,textarea,select,.header-anchor,.diecast-doc-footer,[hidden],[aria-hidden="true"]';
const blocks = 'h1,h2,h3,h4,h5,h6,p,li,td,th,pre,dt,dd,blockquote,figcaption,div,section';

type Segment = { node: Text; start: number; end: number };
type Group = { block: Element; text: string; segments: Segment[] };

function makePattern(terms: string[]) {
  const unique = [...new Set(terms.map(s => s.trim()).filter(Boolean))]
    .sort((a, b) => b.length - a.length);
  if (!unique.length) return undefined;
  return new RegExp(unique.map(s => s.replace(/[.*+?^$\{\}()|[\]\\]/g, '\\$&')).join('|'), 'giu');
}

function groupsIn(root: Element): Group[] {
  const groups: Group[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const parent = node.parentElement;
    if (!parent || !node.data || parent.closest(excluded)) continue;
    const block = parent.closest(blocks) ?? parent;
    let group = groups.at(-1);
    if (!group || group.block !== block) {
      group = { block, text: '', segments: [] };
      groups.push(group);
    }
    const start = group.text.length;
    group.text += node.data;
    group.segments.push({ node, start, end: group.text.length });
  }
  return groups;
}

function rangesFor(group: Group, pattern: RegExp): Range[] {
  const ranges: Range[] = [];
  pattern.lastIndex = 0;
  for (const match of group.text.matchAll(pattern)) {
    const start = match.index!;
    const end = start + match[0].length;
    const first = group.segments.find(s => s.start <= start && start < s.end);
    const last = group.segments.find(s => s.start < end && end <= s.end);
    if (!first || !last) continue;
    const range = new Range();
    range.setStart(first.node, start - first.start);
    range.setEnd(last.node, end - last.start);
    ranges.push(range);
  }
  return ranges;
}

export function clearSearchHighlight() {
  if (typeof CSS === 'undefined' || !CSS.highlights) return;
  CSS.highlights.delete(normalName);
  CSS.highlights.delete(activeName);
}

export function updateSearchHighlight(query: string, selectedId: string, matchedTerms: string[], scroll: boolean) {
  clearSearchHighlight();
  if (typeof Highlight === 'undefined' || typeof CSS === 'undefined' || !CSS.highlights) return;
  const trimmed = query.trim();
  if (!trimmed) return;
  // Query tokens follow the same punctuation/whitespace boundaries as local search.
  // Also include the entire query, so an exact phrase is highlighted as a unit.
  const pattern = makePattern([trimmed, ...trimmed.split(/[\n\r\p{Z}\p{P}]+/u)]);
  if (!pattern) return;
  const root = document.querySelector('.VPContent .vp-doc');
  if (!root) return;
  let heading: Element | undefined;
  let nextHeading: Element | undefined;
  if (selectedId) {
    const hash = new URL(selectedId, window.location.href).hash.slice(1);
    let decoded = hash;
    try { decoded = decodeURIComponent(hash); } catch { /* retain malformed hash */ }
    const all = [...root.querySelectorAll(headings)];
    const i = all.findIndex(h => h.id === decoded);
    if (i !== -1) {
      heading = all[i];
      nextHeading = all[i + 1];
    }
  }
  function isActive(group: Group) {
    if (!selectedId) return false;
    if (!heading) return !new URL(selectedId, window.location.href).hash;
    const block = group.block;
    const after = block === heading || !!(heading.compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING);
    const before = !nextHeading || (block !== nextHeading && !!(block.compareDocumentPosition(nextHeading) & Node.DOCUMENT_POSITION_FOLLOWING));
    return after && before;
  }
  const normal: Range[] = [];
  const active: Range[] = [];
  const selectedGroups: Group[] = [];
  for (const group of groupsIn(root)) {
    const matches = rangesFor(group, pattern);
    if (isActive(group)) {
      selectedGroups.push(group);
      active.push(...matches);
    } else {
      normal.push(...matches);
    }
  }
  // Fuzzy search can select a section without a literal query hit. In that
  // case, emphasize the actual indexed terms in that section, like Details.
  if (selectedId && !active.length) {
    const fallback = makePattern(matchedTerms);
    if (fallback) for (const group of selectedGroups) active.push(...rangesFor(group, fallback));
  }
  CSS.highlights.set(normalName, new Highlight(...normal));
  const selectedHighlight = new Highlight(...active);
  selectedHighlight.priority = 1;
  CSS.highlights.set(activeName, selectedHighlight);
  if (scroll) {
    const first = active.map(range => range.getBoundingClientRect())
      .find(rect => rect.width > 0 && rect.height > 0);
    const navBottom = document.querySelector('.VPNav')?.getBoundingClientRect().bottom ?? 64;
    if (first && (first.top < Math.max(navBottom, 0) + 12 || first.bottom > window.innerHeight - 24)) {
      window.scrollBy({ top: first.top - window.innerHeight * 0.35, behavior: 'auto' });
    }
  }
}
