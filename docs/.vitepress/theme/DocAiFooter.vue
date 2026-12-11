<script setup lang="ts">
import { useData } from 'vitepress';

const { lang, site } = useData();
const base = site.value.base || '/';
</script>

<template>
  <footer class="diecast-doc-footer" aria-label="Document footer">
    <span class="diecast-doc-footer-meta">MIT License · com.stonekiln.spels-diecast (0.6.1+)</span>
    <span class="diecast-doc-footer-links">
      {{ lang === 'en' ? 'For AI / LLMs:' : 'AI向けテキスト:' }}
      <a :href="`${base}llms-full.txt`" target="_blank" rel="noopener">llms-full.txt</a>
      /
      <a :href="`${base}llms.txt`" target="_blank" rel="noopener">llms.txt</a>
    </span>
  </footer>
</template>
