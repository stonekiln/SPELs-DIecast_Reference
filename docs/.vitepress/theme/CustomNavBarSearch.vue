<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref } from 'vue';
import { useData } from 'vitepress';

const loadLocalSearchBox = () =>
  import('vitepress/dist/client/theme-default/components/VPLocalSearchBox.vue');

const VPLocalSearchBox = defineAsyncComponent({
  loader: loadLocalSearchBox,
});

interface SearchButtonTranslations {
  buttonText?: string;
  buttonAriaLabel?: string;
}

interface LocalSearchOptionsLike {
  translations?: { button?: SearchButtonTranslations };
  locales?: Record<string, { translations?: { button?: SearchButtonTranslations } }>;
}

const { localeIndex, theme } = useData();
const isMounted = ref(false);
const showSearch = ref(false);

const buttonTranslations = computed(() => {
  const rawOptions = theme.value.search?.options;
  const options =
    rawOptions && typeof rawOptions === 'object'
      ? (rawOptions as LocalSearchOptionsLike)
      : undefined;
  const localeButton = options?.locales?.[localeIndex.value]?.translations?.button;
  const rootButton = options?.translations?.button;

  return {
    buttonText: localeButton?.buttonText ?? rootButton?.buttonText ?? 'Search',
    buttonAriaLabel:
      localeButton?.buttonAriaLabel ?? rootButton?.buttonAriaLabel ?? 'Search',
  };
});

onMounted(() => {
  isMounted.value = true;
  // 検索モーダル本体を初回クリック前に先読みしておき、クリック一発で即座に開くようにする
  void loadLocalSearchBox().catch(() => {});
});

function openSearch() {
  if (!showSearch.value) {
    showSearch.value = true;
  }
}

function closeSearch() {
  showSearch.value = false;
}
</script>

<template>
  <div class="VPNavBarSearch">
    <VPLocalSearchBox
      v-if="isMounted && showSearch"
      @close="closeSearch"
    />

    <div id="local-search">
      <button
        type="button"
        class="diecast-search-button"
        :aria-label="buttonTranslations.buttonAriaLabel"
        aria-haspopup="dialog"
        :aria-expanded="showSearch ? 'true' : 'false'"
        @click.stop.prevent="openSearch"
      >
        <span class="diecast-search-button-container">
          <svg
            class="diecast-search-icon"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            aria-hidden="true"
          >
            <path
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
              d="m14.386 14.386 4.088 4.088-4.088-4.088A7.533 7.533 0 1 1 3.733 3.733a7.533 7.533 0 0 1 10.653 10.653z"
            />
          </svg>
          <span class="diecast-search-placeholder">{{ buttonTranslations.buttonText }}</span>
        </span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.VPNavBarSearch {
  display: flex;
  align-items: center;
  position: relative;
  z-index: 4;
}

@media (min-width: 768px) {
  .VPNavBarSearch {
    flex-grow: 1;
    padding-left: 20px;
  }
}

@media (min-width: 960px) {
  .VPNavBarSearch {
    padding-left: 24px;
  }
}

.diecast-search-button {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 0;
  padding: 0;
  width: 48px;
  height: 55px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--vp-c-text-1);
  cursor: pointer;
  pointer-events: auto;
  transition: border-color 0.25s, background-color 0.25s, color 0.25s;
}

.diecast-search-button:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.diecast-search-button:focus:not(:focus-visible) {
  outline: none;
}

@media (min-width: 768px) {
  .diecast-search-button {
    justify-content: flex-start;
    border-radius: 8px;
    padding: 0 12px;
    width: auto;
    min-width: 84px;
    height: 38px;
    background-color: var(--vp-c-bg-alt);
  }

  .diecast-search-button:hover {
    border-color: var(--vp-c-brand-1);
    background-color: var(--vp-c-bg-alt);
  }
}

.diecast-search-button-container {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.diecast-search-icon {
  display: block;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  color: var(--vp-c-text-1);
  transition: color 0.25s;
}

@media (min-width: 768px) {
  .diecast-search-icon {
    width: 14px;
    height: 14px;
    color: var(--vp-c-text-2);
  }

  .diecast-search-button:hover .diecast-search-icon {
    color: var(--vp-c-text-1);
  }
}

.diecast-search-placeholder {
  display: none;
  font-size: 13px;
  font-weight: 500;
  line-height: 1;
  color: var(--vp-c-text-2);
  transition: color 0.25s;
}

@media (min-width: 768px) {
  .diecast-search-placeholder {
    display: inline-block;
  }

  .diecast-search-button:hover .diecast-search-placeholder {
    color: var(--vp-c-text-1);
  }
}
</style>
