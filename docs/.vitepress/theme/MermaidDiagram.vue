<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useData } from 'vitepress';

const props = defineProps<{
  code: string;
}>();

// custom.css の .vp-doc .diecast-mermaid-svg svg と完全一致させること。
// Mermaid の寸法計測（body 直下の一時 DOM）と .vp-doc 内への実描画で
// 同一フォント・同一サイズを使うことで、日本語ラベルの幅・高さずれを防ぐ。
const DIAGRAM_FONT_FAMILY =
  '"Hiragino Kaku Gothic ProN", "Hiragino Sans", "Noto Sans JP", "Yu Gothic UI", "Meiryo", sans-serif';

const LIGHT_THEME_VARIABLES = {
  darkMode: false,
  fontFamily: DIAGRAM_FONT_FAMILY,
  fontSize: '14px',
  background: '#ffffff',
  primaryColor: '#eff6ff',
  primaryTextColor: '#1e293b',
  primaryBorderColor: '#93c5fd',
  secondaryColor: '#f8fafc',
  secondaryTextColor: '#1e293b',
  secondaryBorderColor: '#cbd5e1',
  tertiaryColor: '#f1f5f9',
  tertiaryTextColor: '#1e293b',
  tertiaryBorderColor: '#cbd5e1',
  lineColor: '#475569',
  textColor: '#1e293b',
  mainBkg: '#eff6ff',
  nodeBkg: '#eff6ff',
  nodeBorder: '#93c5fd',
  nodeTextColor: '#1e293b',
  clusterBkg: '#f8fafc',
  clusterBorder: '#cbd5e1',
  edgeLabelBackground: '#ffffff',
  actorBkg: '#eff6ff',
  actorBorder: '#60a5fa',
  actorTextColor: '#0f172a',
  actorLineColor: '#94a3b8',
  signalColor: '#334155',
  signalTextColor: '#0f172a',
  labelBoxBkgColor: '#e2e8f0',
  labelBoxBorderColor: '#94a3b8',
  labelTextColor: '#0f172a',
  loopTextColor: '#0f172a',
  noteBkgColor: '#fef9c3',
  noteBorderColor: '#eab308',
  noteTextColor: '#1e293b',
};

const DARK_THEME_VARIABLES = {
  darkMode: true,
  fontFamily: DIAGRAM_FONT_FAMILY,
  fontSize: '14px',
};

const { isDark } = useData();
const svgHtml = ref<string>('');
const errorText = ref<string>('');

let renderSequence = 0;

function renderDiagram() {
  if (typeof window === 'undefined') {
    return;
  }
  const source = decodeURIComponent(props.code).trim();
  if (!source) {
    return;
  }
  const dark = isDark.value;
  renderSequence += 1;
  const currentSeq = renderSequence;

  enqueueMermaidRender(async () => {
    try {
      const mermaid = (await import('mermaid')).default;
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: dark ? 'dark' : 'base',
        themeVariables: dark ? DARK_THEME_VARIABLES : LIGHT_THEME_VARIABLES,
        fontFamily: DIAGRAM_FONT_FAMILY,
        flowchart: {
          htmlLabels: true,
          curve: 'basis',
          useMaxWidth: true,
          padding: 16,
          wrappingWidth: 320,
          nodeSpacing: 40,
          rankSpacing: 48,
          diagramPadding: 10,
        },
        sequence: {
          useMaxWidth: true,
          wrap: true,
          wrapPadding: 20,
          width: 270,
          actorMargin: 56,
          noteMargin: 24,
          boxMargin: 18,
          boxTextMargin: 12,
          diagramMarginX: 40,
          diagramMarginY: 32,
          bottomMarginAdj: 44,
          actorFontFamily: DIAGRAM_FONT_FAMILY,
          actorFontSize: 13,
          noteFontFamily: DIAGRAM_FONT_FAMILY,
          noteFontSize: 13,
          messageFontFamily: DIAGRAM_FONT_FAMILY,
          messageFontSize: 14,
        },
      });
      const renderId = `mermaid-svg-${Math.random().toString(36).slice(2, 9)}-${currentSeq}`;
      const { svg } = await mermaid.render(renderId, source);
      if (currentSeq === renderSequence) {
        svgHtml.value = adjustSvgGeometry(svg, source);
        errorText.value = '';
      }
    } catch (err) {
      if (currentSeq === renderSequence) {
        errorText.value = err instanceof Error ? err.message : String(err);
      }
    }
  });
}

// 14px 基準フォントが縮小で 11px 未満に潰れないよう最小幅を確保する。
// sequenceDiagram は 4 列図の視認性維持のため 0.85 倍（横スクロール許容）、
// flowchart は 0.79 倍（14px×0.79=11.06px ≥ 11px）とし、1280px 本文幅への収まりを優先する。
// また sequenceDiagram は日本語 Note の実フォント行高が計測値より膨らんで下端が見切れる
// 場合があるため、viewBox 下端に安全余白を追加する。
function adjustSvgGeometry(svg: string, source: string): string {
  const vbMatch = svg.match(/\bviewBox="([^"]*)"/);
  if (!vbMatch) {
    return svg;
  }
  const parts = vbMatch[1].trim().split(/[\s,]+/).map((v) => Number.parseFloat(v));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
    return svg;
  }
  const [vbX, vbY, vbWidth, vbHeight] = parts;
  if (vbWidth <= 0 || vbHeight <= 0) {
    return svg;
  }

  let updated = svg;
  const isSequence = /^\s*sequenceDiagram\b/.test(source);
  if (isSequence) {
    const paddedHeight = Math.ceil(vbHeight + 32);
    updated = updated.replace(
      /\bviewBox="[^"]*"/,
      `viewBox="${vbX} ${vbY} ${vbWidth} ${paddedHeight}"`
    );
  }

  const minScale = isSequence ? 0.85 : 0.79;
  const minWidthPx = Math.round(vbWidth * minScale);
  return updated.replace(/<svg\b([^>]*)>/, (full, attrs) => {
    if (/\bstyle="/.test(attrs)) {
      return `<svg${attrs.replace(/\bstyle="([^"]*)"/, `style="$1; min-width: ${minWidthPx}px;"`)}>`;
    }
    return `<svg${attrs} style="min-width: ${minWidthPx}px;">`;
  });
}

onMounted(() => {
  renderDiagram();
});

watch(
  () => [isDark.value, props.code],
  () => {
    renderDiagram();
  }
);
</script>

<script lang="ts">
// 同一ページ内の複数 Mermaid 図がグローバル設定・一時 DOM を競合しないよう直列化する。
let mermaidQueue: Promise<void> = Promise.resolve();

function enqueueMermaidRender(task: () => Promise<void>): void {
  mermaidQueue = mermaidQueue.then(task, task);
}
</script>

<template>
  <div class="diecast-mermaid-box" role="img" aria-label="Architecture diagram">
    <div v-if="svgHtml" class="diecast-mermaid-svg" v-html="svgHtml" />
    <pre v-else class="diecast-mermaid-fallback"><code>{{ decodeURIComponent(props.code).trim() }}</code></pre>
    <p v-if="errorText" class="diecast-mermaid-error">Diagram render warning: {{ errorText }}</p>
  </div>
</template>
