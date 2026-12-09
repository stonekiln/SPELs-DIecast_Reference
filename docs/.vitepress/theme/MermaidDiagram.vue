<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useData } from 'vitepress';

const props = defineProps<{
  code: string;
}>();

const { isDark } = useData();
const svgHtml = ref<string>('');
const errorText = ref<string>('');
let instanceCounter = 0;

async function renderDiagram() {
  if (typeof window === 'undefined') {
    return;
  }
  const source = decodeURIComponent(props.code).trim();
  if (!source) {
    return;
  }
  try {
    const mermaid = (await import('mermaid')).default;
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      theme: isDark.value ? 'dark' : 'neutral',
      fontFamily: '"Noto Sans JP", "Inter", system-ui, -apple-system, sans-serif',
      flowchart: {
        htmlLabels: true,
        curve: 'basis',
      },
    });
    instanceCounter += 1;
    const renderId = `mermaid-svg-${Math.random().toString(36).slice(2, 9)}-${instanceCounter}`;
    const { svg } = await mermaid.render(renderId, source);
    svgHtml.value = svg;
    errorText.value = '';
  } catch (err) {
    errorText.value = err instanceof Error ? err.message : String(err);
  }
}

onMounted(() => {
  void renderDiagram();
});

watch(
  () => [isDark.value, props.code],
  () => {
    void renderDiagram();
  }
);
</script>

<template>
  <div class="diecast-mermaid-box" role="img" aria-label="Architecture diagram">
    <div v-if="svgHtml" class="diecast-mermaid-svg" v-html="svgHtml" />
    <pre v-else class="diecast-mermaid-fallback"><code>{{ decodeURIComponent(props.code).trim() }}</code></pre>
    <p v-if="errorText" class="diecast-mermaid-error">Diagram render warning: {{ errorText }}</p>
  </div>
</template>
