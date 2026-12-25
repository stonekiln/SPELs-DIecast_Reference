<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useData } from 'vitepress';

const { lang } = useData();
const storageKey = 'diecast:sidebar-hidden';
const hidden = ref(false);
const title = computed(() => lang.value === 'ja'
  ? (hidden.value ? 'サイドバーを表示' : 'サイドバーを隠す')
  : (hidden.value ? 'Show sidebar' : 'Hide sidebar'));

function applyPreference() {
  document.documentElement.classList.toggle('diecast-sidebar-hidden', hidden.value);
}
onMounted(() => {
  try { hidden.value = localStorage.getItem(storageKey) === 'true'; } catch { /* storage unavailable */ }
  applyPreference();
});
watch(hidden, () => {
  applyPreference();
  try { localStorage.setItem(storageKey, String(hidden.value)); } catch { /* continue for this session */ }
});
onBeforeUnmount(() => {
  document.documentElement.classList.remove('diecast-sidebar-hidden');
});
</script>

<template>
  <button type="button" class="diecast-sidebar-toggle"
    :aria-label="title" :title="title" :aria-expanded="!hidden"
    aria-controls="VPSidebarNav" @click="hidden = !hidden">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2"/>
      <path d="M9 4v16"/>
      <path v-if="hidden" d="m13 9 3 3-3 3"/>
      <path v-else d="m16 9-3 3 3 3"/>
    </svg>
  </button>
</template>
