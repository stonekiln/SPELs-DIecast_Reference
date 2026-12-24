<script setup lang="ts">
import { useData } from 'vitepress';
import referenceMeta from '../reference-meta.json';

const { lang } = useData();
const updatedLabel = referenceMeta.updatedAt.slice(0, 16).replace('T', ' ') + ' JST';
</script>

<template>
  <div class="diecast-reference-meta">
    <span class="diecast-reference-meta-item">
      <span>{{ lang === 'ja' ? 'サイト最終更新：' : 'Site updated: ' }}</span>
      <time :datetime="referenceMeta.updatedAt">{{ updatedLabel }}</time>
    </span>
    <span class="diecast-reference-meta-item">
      <span>{{ lang === 'ja' ? '最新対応版：' : 'Latest documented version: ' }}</span>
      <strong>{{ referenceMeta.latestSupportedVersion }}</strong>
    </span>
  </div>
</template>

<style scoped>
.diecast-reference-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  margin-bottom: 16px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
}
.diecast-reference-meta-item {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 4px;
  min-width: 0;
}
.diecast-reference-meta time {
  font-variant-numeric: tabular-nums;
}
.diecast-reference-meta strong {
  color: var(--vp-c-brand-1);
  font-weight: 600;
}
</style>
