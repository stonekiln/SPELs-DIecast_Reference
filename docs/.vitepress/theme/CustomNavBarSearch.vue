<script setup lang="ts">
import { computed, defineAsyncComponent, markRaw, onMounted, onBeforeUnmount, nextTick, ref, shallowRef, watch } from 'vue';
import { useData, useRouter } from 'vitepress';
import { useLocalStorage, useSessionStorage } from '@vueuse/core';
import MiniSearch, { type SearchResult } from 'minisearch';
import localSearchIndex from '@localSearchIndex';
import { clearSearchHighlight, updateSearchHighlight } from './searchHighlight';
import { orderedSearchResults } from './searchOrder.mjs';

const loadLocalSearchBox = () =>
  import('vitepress/dist/client/theme-default/components/VPLocalSearchBox.vue');
const VPLocalSearchBox = defineAsyncComponent({ loader: loadLocalSearchBox });
const { localeIndex, theme, site } = useData();
const router = useRouter();
const mounted = ref(false);
const showSearch = ref(false);
const detailsButton = ref<HTMLButtonElement>();
// Same session key as VitePress's own local search dialog.
const query = useSessionStorage('vitepress:local-search-filter', '');
const storedOrder = useLocalStorage('diecast:search-order', 'page', { initOnMounted: true });
const searchOrder = computed(() => storedOrder.value === 'relevance' ? 'relevance' : 'page');
function toggleSearchOrder() {
  storedOrder.value = searchOrder.value === 'page' ? 'relevance' : 'page';
}
const index = shallowRef<MiniSearch>();
const loading = ref(false);
const failed = ref(false);
const navigating = ref(false);
const selectedId = ref('');
const ja = computed(() => localeIndex.value === 'root');
const labels = computed(() => ja.value ? {
  search: '検索', previous: '前の検索結果', next: '次の検索結果',
  details: '詳細', detailLabel: '詳細検索を開く', loading: '検索中',
  failed: '検索を読み込めませんでした', empty: '該当なし',
  pageOrder: 'ページ順', relevanceOrder: '関連度順', sort: '検索順', switchOrder: '切替',
} : {
  search: 'Search', previous: 'Previous result', next: 'Next result',
  details: 'Details', detailLabel: 'Open detailed search', loading: 'Searching',
  failed: 'Could not load search', empty: 'No results',
  pageOrder: 'Page order', relevanceOrder: 'Relevance', sort: 'Search order', switchOrder: 'Switch to',
});

const orderLabel = computed(() => searchOrder.value === 'page' ? labels.value.pageOrder : labels.value.relevanceOrder);
const otherOrderLabel = computed(() => searchOrder.value === 'page' ? labels.value.relevanceOrder : labels.value.pageOrder);
const orderTitle = computed(() => `${labels.value.sort}: ${orderLabel.value} (${labels.value.switchOrder}: ${otherOrderLabel.value})`);

onMounted(() => {
  mounted.value = true;
  void loadLocalSearchBox().catch(() => {});
  window.addEventListener('hashchange', syncLocation);
});
onBeforeUnmount(() => {
  window.removeEventListener('hashchange', syncLocation);
  cancelAnimationFrame(highlightFrame);
  clearSearchHighlight();
});

// Use the same locale index and matching configuration as VPLocalSearchBox.
// Navigation and Details share the same full hit list in the selected order.
watch([mounted, localeIndex], async ([ready, locale], _, onCleanup) => {
  if (!ready) return;
  let stale = false;
  onCleanup(() => { stale = true; });
  index.value = undefined;
  failed.value = false;
  loading.value = true;
  selectedId.value = '';
  try {
    const options = theme.value.search?.provider === 'local'
      ? theme.value.search.options?.miniSearch : undefined;
    const raw = (await localSearchIndex[locale]?.())?.default;
    const loaded = MiniSearch.loadJSON(raw, {
      fields: ['title', 'titles', 'text'],
      storeFields: ['title', 'titles'],
      searchOptions: {
        fuzzy: 0.2, prefix: true, boost: { title: 4, text: 2, titles: 1 },
        ...options?.searchOptions,
      },
      ...options?.options,
    });
    if (!stale) index.value = markRaw(loaded);
  } catch {
    if (!stale) failed.value = true;
  } finally {
    if (!stale) loading.value = false;
  }
}, { immediate: true });

const results = computed<SearchResult[]>(() =>
  query.value.trim() && index.value
    ? orderedSearchResults(index.value, query.value, theme.value.sidebar, site.value.base, searchOrder.value)
    : []);
const selected = computed(() => results.value.findIndex(r => r.id === selectedId.value));
const count = computed(() => query.value.trim()
  ? loading.value ? labels.value.loading
    : failed.value ? labels.value.failed
    : results.value.length ? `${selected.value + 1}/${results.value.length}` : labels.value.empty
  : '');
const disabled = computed(() => !results.value.length || navigating.value);

function locationKey(value: string) {
  const url = new URL(value, window.location.href);
  let hash = url.hash;
  try { hash = decodeURIComponent(hash); } catch { /* retain malformed hash */ }
  return url.pathname.replace(/(?:\/index)?\.html$/, '').replace(/\/$/, '') + hash;
}

function syncLocation() {
  if (!mounted.value) return;
  const current = locationKey(window.location.href);
  selectedId.value = results.value.find(r => locationKey(r.id) === current)?.id ?? '';
}
let highlightFrame = 0;
function scheduleHighlight(scroll = false) {
  if (!mounted.value) return;
  cancelAnimationFrame(highlightFrame);
  highlightFrame = requestAnimationFrame(() => {
    const current = results.value[selected.value];
    updateSearchHighlight(query.value, current?.id ?? '', Object.keys(current?.match ?? {}), scroll);
  });
}
watch(query, () => {
  selectedId.value = '';
  clearSearchHighlight();
});
watch(() => router.route.path, syncLocation);
watch([mounted, query, selectedId, () => router.route.path, index], () => {
  scheduleHighlight();
}, { flush: 'post' });

async function step(direction: -1 | 1) {
  if (disabled.value) return;
  const hits = results.value;
  const current = selected.value;
  const next = current < 0 ? (direction === 1 ? 0 : hits.length - 1)
    : (current + direction + hits.length) % hits.length;
  const id = hits[next].id;
  navigating.value = true;
  try {
    await router.go(id);
    if (results.value.some(r => r.id === id)) {
      selectedId.value = id;
      await nextTick();
      scheduleHighlight(true);
    }
  } finally {
    navigating.value = false;
  }
}

function onInputKey(event: KeyboardEvent) {
  if (event.isComposing || event.keyCode === 229) return;
  if (event.key === 'Enter' || event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    void step(event.key === 'ArrowUp' || (event.key === 'Enter' && event.shiftKey) ? -1 : 1);
  }
}

function openSearch() {
  showSearch.value = true;
}
function closeSearch() {
  showSearch.value = false;
  // Preserve the shared search word. The modal may initiate asynchronous routing.
  requestAnimationFrame(() => {
    syncLocation();
    scheduleHighlight();
    detailsButton.value?.focus({ preventScroll: true });
  });
}
</script>

<template>
  <div class="VPNavBarSearch">
    <VPLocalSearchBox v-if="mounted && showSearch"  :search-order="searchOrder" @close="closeSearch" />
    <div id="local-search" role="search" class="diecast-search-bar">
      <svg class="diecast-search-icon" viewBox="0 0 20 20" aria-hidden="true">
        <path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"
          d="m14.386 14.386 4.088 4.088-4.088-4.088A7.533 7.533 0 1 1 3.733 3.733a7.533 7.533 0 0 1 10.653 10.653z" />
      </svg>
      <input v-model="query" class="diecast-search-input" type="search"
        :placeholder="labels.search" :aria-label="labels.search" maxlength="64"
        autocomplete="off" spellcheck="false" @keydown="onInputKey" />
      <span class="diecast-search-count" role="status" aria-live="polite" :title="count">{{ count }}</span>
      <button type="button" class="diecast-search-step" :disabled="disabled"
        :aria-label="labels.previous" :title="labels.previous" @click="step(-1)">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 10 4-4 4 4" /></svg>
      </button>
      <button type="button" class="diecast-search-step" :disabled="disabled"
        :aria-label="labels.next" :title="labels.next" @click="step(1)">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" /></svg>
      </button>
      <button type="button" class="diecast-search-sort" :aria-label="orderTitle" :title="orderTitle"
        :aria-pressed="searchOrder === 'relevance'" :data-order="searchOrder" @click="toggleSearchOrder">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path v-if="searchOrder === 'page'" d="M3 3h3v3H3z M8 4.5h5 M3 8h3v3H3z M8 9.5h5" />
          <path v-else d="M3 3h10 M3 7h7 M3 11h4" />
        </svg>
        <span>{{ orderLabel }}</span>
      </button>
      <button ref="detailsButton" type="button" class="diecast-search-details"
        :aria-label="labels.detailLabel" aria-haspopup="dialog" :aria-expanded="showSearch"
        @click.stop="openSearch">{{ labels.details }}</button>
    </div>
  </div>
</template>

<style scoped>
.VPNavBarSearch {
  display: flex;
  align-items: center;
  position: relative;
  z-index: 4;
  flex: 1 1 auto;
  min-width: 0;
  padding-left: 8px;
}
.diecast-search-bar {
  display: flex;
  align-items: center;
  gap: 2px;
  width: 100%;
  max-width: 330px;
  min-width: 0;
  height: 38px;
  padding: 0 5px 0 8px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-alt);
  color: var(--vp-c-text-2);
  pointer-events: auto;
}
.diecast-search-bar:focus-within { border-color: var(--vp-c-brand-1); }
.diecast-search-icon { flex: none; width: 15px; height: 15px; }
.diecast-search-input {
  flex: 1 1 70px;
  min-width: 24px;
  width: 0;
  padding: 4px;
  font-size: 13px;
  color: var(--vp-c-text-1);
}
.diecast-search-count {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  max-width: 44px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.diecast-search-count:empty { display: none; }
.diecast-search-step, .diecast-search-details, .diecast-search-sort {
  flex: none;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  font-size: 12px;
  color: var(--vp-c-text-1);
}
.diecast-search-step { width: 26px; }
.diecast-search-step svg, .diecast-search-sort svg {
  width: 16px;
  height: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.diecast-search-details { padding: 0 5px; border-left: 1px solid var(--vp-c-divider); }
.diecast-search-sort { gap: 3px; padding: 0 4px; }
.diecast-search-sort span { white-space: nowrap; }
.diecast-search-sort[aria-pressed="true"] { color: var(--vp-c-brand-1); background: var(--vp-c-brand-soft); }
@media (max-width: 1399px) {
  .diecast-search-sort { width: 23px; padding: 0; }
  .diecast-search-sort span { display: none; }
}
.diecast-search-step:disabled { opacity: .35; cursor: default; }
.diecast-search-step:not(:disabled):hover, .diecast-search-details:hover, .diecast-search-sort:hover {
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}
.diecast-search-step:focus-visible, .diecast-search-details:focus-visible, .diecast-search-sort:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: -2px;
}
@media (min-width: 768px) {
  .VPNavBarSearch { padding-left: 12px; }
}
@media (max-width: 767px), (min-width: 960px) and (max-width: 1199px) {
  .diecast-search-bar { gap: 0; padding: 0 3px; }
  .diecast-search-step { width: 22px; }
  .diecast-search-count { max-width: 32px; font-size: 10px; }
}
</style>
