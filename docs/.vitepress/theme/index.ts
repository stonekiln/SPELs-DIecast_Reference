import { h } from 'vue';
import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import MermaidDiagram from './MermaidDiagram.vue';
import DocAiFooter from './DocAiFooter.vue';
import ReferenceMetadata from './ReferenceMetadata.vue';
import SidebarToggle from './SidebarToggle.vue';
import './custom.css';

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'nav-bar-content-before': () => h(SidebarToggle),
      'doc-before': () => h(ReferenceMetadata),
      'doc-after': () => h(DocAiFooter),
    });
  },
  enhanceApp({ app }) {
    app.component('MermaidDiagram', MermaidDiagram);
  },
} satisfies Theme;
