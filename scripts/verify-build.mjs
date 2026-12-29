import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import MiniSearch from 'minisearch';
import { normalizeSearchPage, orderedSearchResults, sidebarPageOrder } from '../docs/.vitepress/theme/searchOrder.mjs';
import { JA_PAGES, loadAiContextEntries } from './generate-llms-txt.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const docsDir = path.join(rootDir, 'docs');
const distDir = path.join(docsDir, '.vitepress', 'dist');
const BASE_PREFIX = '/SPELs-DIecast_Reference/';

function walkFiles(dir, extFilter) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '.vitepress' && dir === docsDir) {
        continue;
      }
      results.push(...walkFiles(full, extFilter));
    } else if (!extFilter || full.endsWith(extFilter)) {
      results.push(full);
    }
  }
  return results;
}

function resolveDistTarget(relPath) {
  const clean = relPath.replace(/^\/+/, '');
  if (clean === '') {
    const idx = path.join(distDir, 'index.html');
    return fs.existsSync(idx) ? idx : null;
  }
  const direct = path.join(distDir, clean);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) {
    return direct;
  }
  if (clean.endsWith('/')) {
    const dirIdx = path.join(distDir, clean, 'index.html');
    if (fs.existsSync(dirIdx)) {
      return dirIdx;
    }
  }
  const htmlFile = path.join(distDir, `${clean}.html`);
  if (fs.existsSync(htmlFile)) {
    return htmlFile;
  }
  const subIdx = path.join(distDir, clean, 'index.html');
  if (fs.existsSync(subIdx)) {
    return subIdx;
  }
  return null;
}

function extractHtmlIds(html) {
  const ids = new Set();
  const re = /\bid="([^"]+)"/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    ids.add(m[1]);
    try {
      ids.add(decodeURIComponent(m[1]));
    } catch {
      // ignore malformed URI sequence
    }
  }
  return ids;
}

async function main() {
  const errors = [];

  if (!fs.existsSync(distDir)) {
    throw new Error(`Build output directory not found: ${distDir}`);
  }

  // 1. Verify required output artifacts
  const requiredOutputs = [
    'index.html',
    'introduction.html',
    'getting-started.html',
    'concepts.html',
    'scopes.html',
    'prefabs-and-molds.html',
    'events.html',
    'lifetimes-and-pooling.html',
    'input-system.html',
    'ai-tools.html',
    'diagnostics.html',
    'errors.html',
    'api-and-changelog.html',
    'legacy.html',
    'en/index.html',
    'en/introduction.html',
    'en/getting-started.html',
    'en/concepts.html',
    'en/scopes.html',
    'en/prefabs-and-molds.html',
    'en/events.html',
    'en/lifetimes-and-pooling.html',
    'en/input-system.html',
    'en/ai-tools.html',
    'en/diagnostics.html',
    'en/errors.html',
    'en/api-and-changelog.html',
    'en/legacy.html',
    'llms-full.txt',
    'llms.txt',
  ];

  for (const rel of requiredOutputs) {
    const target = path.join(distDir, rel);
    if (!fs.existsSync(target)) {
      errors.push(`Missing required build output: ${rel}`);
    }
  }

  // Verify the shared site-update metadata on every Japanese and English document.
  const referenceMeta = JSON.parse(fs.readFileSync(path.join(docsDir, '.vitepress', 'reference-meta.json'), 'utf8'));
  const { updatedAt, latestSupportedVersion } = referenceMeta;
  const validTimestamp = typeof updatedAt === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\+09:00$/.test(updatedAt)
    && Number.isFinite(Date.parse(updatedAt))
    && new Date(Date.parse(updatedAt) + 9 * 60 * 60 * 1000).toISOString().slice(0, 19) === updatedAt.slice(0, 19);
  if (!validTimestamp) {
    errors.push('reference-meta.json: updatedAt must be a valid ISO 8601 minute in JST (+09:00)');
  }
  if (typeof latestSupportedVersion !== 'string' || !/^\d+\.\d+\.\d+$/.test(latestSupportedVersion)) {
    errors.push('reference-meta.json: latestSupportedVersion must be a released X.Y.Z package version');
  }
  if (validTimestamp && typeof latestSupportedVersion === 'string') {
    const updatedLabel = updatedAt.slice(0, 16).replace('T', ' ') + ' JST';
    for (const rel of requiredOutputs.filter((p) => p.endsWith('.html'))) {
      const target = path.join(distDir, rel);
      if (!fs.existsSync(target)) continue;
      const html = fs.readFileSync(target, 'utf8');
      const panels = [...html.matchAll(/<div[^>]*class="diecast-reference-meta"[^>]*>[\s\S]*?<\/div>/g)];
      const en = rel.startsWith('en/');
      if (panels.length !== 1 || !panels[0][0].includes(en ? 'Site updated:' : 'サイト最終更新：')
        || !panels[0][0].includes(en ? 'Latest documented version:' : '最新対応版：')
        || !panels[0][0].includes(`datetime="${updatedAt}"`)
        || !panels[0][0].includes(`>${updatedLabel}</time>`)
        || !panels[0][0].includes(`>${latestSupportedVersion}</strong>`)) {
        errors.push(`Reference update metadata missing or inconsistent in ${rel}`);
      }
    }
  }

  // 2. Verify llms-full.txt includes every page in JA_PAGES
  const llmsFullPath = path.join(distDir, 'llms-full.txt');
  if (fs.existsSync(llmsFullPath)) {
    const llmsText = fs.readFileSync(llmsFullPath, 'utf8');
    for (const p of JA_PAGES) {
      if (!llmsText.includes(`[${p.id}]`)) {
        errors.push(`llms-full.txt is missing section [${p.id}] (${p.file})`);
      }
    }
  }

  // 3. Verify internal links & anchors across all built HTML pages
  const htmlFiles = walkFiles(distDir, '.html');
  const htmlIdCache = new Map();
  const getIds = (filePath) => {
    if (!htmlIdCache.has(filePath)) {
      htmlIdCache.set(filePath, extractHtmlIds(fs.readFileSync(filePath, 'utf8')));
    }
    return htmlIdCache.get(filePath);
  };

  for (const htmlFile of htmlFiles) {
    const relSource = path.relative(distDir, htmlFile);
    const html = fs.readFileSync(htmlFile, 'utf8');
    const attrRe = /\b(?:href|src)="([^"]+)"/g;
    let m;
    while ((m = attrRe.exec(html)) !== null) {
      const rawUrl = m[1].trim();
      if (
        !rawUrl ||
        rawUrl.startsWith('http://') ||
        rawUrl.startsWith('https://') ||
        rawUrl.startsWith('mailto:') ||
        rawUrl.startsWith('javascript:') ||
        rawUrl.startsWith('data:')
      ) {
        continue;
      }

      if (rawUrl.startsWith('#')) {
        const anchor = decodeURIComponent(rawUrl.slice(1));
        if (anchor && !getIds(htmlFile).has(anchor) && !getIds(htmlFile).has(rawUrl.slice(1))) {
          errors.push(`Broken same-page anchor in ${relSource}: ${rawUrl}`);
        }
        continue;
      }

      if (rawUrl.startsWith('/')) {
        if (!rawUrl.startsWith(BASE_PREFIX)) {
          errors.push(`Root-relative URL missing base '${BASE_PREFIX}' in ${relSource}: ${rawUrl}`);
          continue;
        }
        const withoutBase = rawUrl.slice(BASE_PREFIX.length);
        const [pathPart, hashPart] = withoutBase.split('#');
        const cleanPath = pathPart.split('?')[0];
        const targetFile = resolveDistTarget(cleanPath);
        if (!targetFile) {
          errors.push(`Broken internal link in ${relSource}: ${rawUrl}`);
          continue;
        }
        if (hashPart && targetFile.endsWith('.html')) {
          const decoded = decodeURIComponent(hashPart);
          const ids = getIds(targetFile);
          if (decoded && !ids.has(decoded) && !ids.has(hashPart)) {
            errors.push(`Broken target anchor in ${relSource}: ${rawUrl} (missing #${decoded} in ${path.relative(distDir, targetFile)})`);
          }
        }
      }
    }
  }

  // 4. Terminology, deprecated API & optional external forbidden-word audit on Markdown sources
  const extraForbiddenWords = (process.env.DIECAST_FORBIDDEN_WORDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const deprecatedApisOutsideMigration = [
    /\bRegisterPooled\b/,
    /\bActionFactory\b/,
    /\bReleaseRequest\b/,
    /\bhub\.Release\b/,
    /\bbuilder\.Register\s*</,
  ];

  const mdFiles = walkFiles(docsDir, '.md');
  for (const mdFile of mdFiles) {
    const relMd = path.relative(docsDir, mdFile).split(path.sep).join('/');
    const content = fs.readFileSync(mdFile, 'utf8');

    for (const bad of extraForbiddenWords) {
      if (content.includes(bad)) {
        errors.push(`Forbidden word guard failed in docs/${relMd}: found '${bad}'`);
      }
    }

    if (!['api-and-changelog.md', 'legacy.md', 'en/api-and-changelog.md', 'en/legacy.md'].includes(relMd)) {
      for (const re of deprecatedApisOutsideMigration) {
        if (re.test(content)) {
          errors.push(`Deprecated pre-0.5.0 API found in active guide docs/${relMd}: matched ${re}`);
        }
      }
    }

    // Mermaid sequenceDiagram syntax hazard guard: '#' starts an inline comment and ';' terminates statements
    for (const blockMatch of content.matchAll(/```mermaid\r?\n([\s\S]*?)```/g)) {
      const lines = blockMatch[1].split(/\r?\n/);
      const firstLine = (lines.find((l) => l.trim().length > 0) || '').trim();
      if (!firstLine.startsWith('sequenceDiagram')) {
        continue;
      }
      lines.forEach((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('%%')) {
          return;
        }
        if (trimmed.includes('#')) {
          errors.push(`Mermaid sequenceDiagram contains '#' (truncates text in Mermaid lexer) in docs/${relMd}: "${trimmed}"`);
        }
        const withoutEntities = trimmed.replace(/&[a-zA-Z0-9#]+;/g, '');
        if (withoutEntities.includes(';')) {
          errors.push(`Mermaid sequenceDiagram contains ';' (truncates text in Mermaid lexer) in docs/${relMd} line ${idx + 1}: "${trimmed}"`);
        }
      });
    }
  }

  // 4a. Japanese/English parity: every docs/*.md must have a docs/en/*.md counterpart with the same structure.
  // The rule (JA changes must be mirrored in EN in the same PR) is documented in README.md.
  for (const jaFile of fs.readdirSync(docsDir).filter((name) => name.endsWith('.md'))) {
    const enFile = path.join(docsDir, 'en', jaFile);
    if (!fs.existsSync(enFile)) {
      errors.push(`English page is missing for docs/${jaFile}: create docs/en/${jaFile}`);
      continue;
    }
    const ja = describeStructure(fs.readFileSync(path.join(docsDir, jaFile), 'utf8'));
    const en = describeStructure(fs.readFileSync(enFile, 'utf8'));
    for (const key of ['h2', 'h3', 'codeFences', 'mermaid']) {
      if (ja[key] !== en[key]) {
        errors.push(`JA/EN structure differs in docs/${jaFile}: ${key} ja=${ja[key]} en=${en[key]} (update docs/en/${jaFile} together with the Japanese page)`);
      }
    }
    if (ja.anchors.join(',') !== en.anchors.join(',')) {
      errors.push(`JA/EN custom anchors differ in docs/${jaFile}: ja=[${ja.anchors.join(', ')}] en=[${en.anchors.join(', ')}]`);
    }
  }
  for (const enFile of fs.readdirSync(path.join(docsDir, 'en')).filter((name) => name.endsWith('.md'))) {
    if (enFile !== 'index.md' && !fs.existsSync(path.join(docsDir, enFile))) {
      errors.push(`docs/en/${enFile} has no Japanese counterpart docs/${enFile}`);
    }
  }

  // 4b. Verify llms-full.txt is absent from top nav and present in footer, inline search is rendered without shortcut keycaps, and ai-context/ is excluded from VitePress HTML
  for (const landingRel of ['index.html', 'concepts.html', 'en/index.html']) {
    const landingPath = path.join(distDir, landingRel);
    if (!fs.existsSync(landingPath)) {
      continue;
    }
    const landingHtml = fs.readFileSync(landingPath, 'utf8');
    if (landingRel === 'index.html' || landingRel === 'en/index.html') {
      const navMatch = landingHtml.match(/<nav[^>]*class="[^"]*VPNavBarMenu[^"]*"[^>]*>[\s\S]*?<\/nav>/);
      if (navMatch && navMatch[0].includes('llms-full.txt')) {
        errors.push(`Top nav must not contain llms-full.txt link (${landingRel})`);
      }
      const footerMatches = [...landingHtml.matchAll(/<footer[^>]*class="[^"]*(?:VPFooter|diecast-doc-footer)[^"]*"[^>]*>[\s\S]*?<\/footer>/g)];
      if (!footerMatches.some((m) => m[0].includes(`${BASE_PREFIX}llms-full.txt`))) {
        errors.push(`Footer is missing ${BASE_PREFIX}llms-full.txt link (${landingRel})`);
      }
    }
    const searchMatch = landingHtml.match(/<div[^>]*class="[^"]*VPNavBarSearch[^"]*"[^>]*>[\s\S]*?<\/button><\/div><\/div>/);
    if (!searchMatch) {
      errors.push(`Inline search container missing in ${landingRel}`);
    } else {
      for (const token of ['diecast-search-input', 'diecast-search-step', 'diecast-search-details', 'diecast-search-count']) {
        if (!searchMatch[0].includes(token)) errors.push(`Expected ${token} in ${landingRel}`);
      }
      if (searchMatch[0].includes('DocSearch-Button-Keys') || searchMatch[0].includes('<kbd')) {
        errors.push(`Keyboard shortcut keycaps must not appear in search button (${landingRel})`);
      }
    }
  }

  const themeChunkDir = path.join(distDir, 'assets', 'chunks');
  if (fs.existsSync(themeChunkDir)) {
    const themeFile = fs.readdirSync(themeChunkDir).find((name) => name.startsWith('theme.') && name.endsWith('.js'));
    if (themeFile) {
      const themeJs = fs.readFileSync(path.join(themeChunkDir, themeFile), 'utf8');
      if (!themeJs.includes('CustomNavBarSearch')) {
        errors.push(`Expected CustomNavBarSearch to replace VPNavBarSearch in ${themeFile}`);
      }
      if (themeJs.includes('DocSearch-Button-Keys')) {
        errors.push(`Default VPNavBarSearchButton shortcut UI leaked into ${themeFile}`);
      }
      if (/onKeyStroke\(["']k["']/.test(themeJs) || /\.metaKey\|\|[a-zA-Z0-9_$]+\.ctrlKey/.test(themeJs) || /\.ctrlKey\|\|[a-zA-Z0-9_$]+\.metaKey/.test(themeJs)) {
        errors.push(`Ctrl+K / Cmd+K search shortcut listener must be disabled in ${themeFile}`);
      }
    }
  }

  for (const htmlFile of htmlFiles) {
    const relHtml = path.relative(distDir, htmlFile);
    if (relHtml.startsWith('ai-context')) {
      errors.push(`ai-context file leaked into built HTML output: ${relHtml}`);
    }
  }

  const aiEntries = loadAiContextEntries();
  const llmsFullText = fs.existsSync(llmsFullPath) ? fs.readFileSync(llmsFullPath, 'utf8') : '';
  for (const [idx, entry] of aiEntries.entries()) {
    const id = `AI-${String(idx + 1).padStart(2, '0')}`;
    if (llmsFullText && !llmsFullText.includes(`[${id}]`)) {
      errors.push(`llms-full.txt is missing ai-context section [${id}] (${entry.name})`);
    }
    for (const bad of extraForbiddenWords) {
      if (entry.body.includes(bad)) {
        errors.push(`Forbidden word guard failed in ai-context/${entry.name}: found '${bad}'`);
      }
    }
  }

  // 5. Verify built local search index with VitePress client-equivalent deserialization
  const searchSummary = await verifyLocalSearchIndex(errors);

  if (errors.length > 0) {
    console.error(`[verify-build] FAILED with ${errors.length} error(s):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `[verify-build] PASSED: ${htmlFiles.length} HTML files, ${mdFiles.length} Markdown sources, llms-full.txt, base prefix '${BASE_PREFIX}', zero broken links/anchors, zero contamination, local search (${searchSummary}).`
  );
}

// Counts headings, code fences and mermaid blocks outside of fenced code, plus {#custom-anchor} ids on headings.
function describeStructure(markdown) {
  const lines = markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').split(/\r?\n/);
  const result = { h2: 0, h3: 0, codeFences: 0, mermaid: 0, anchors: [] };
  let inFence = false;
  for (const line of lines) {
    if (/^```/.test(line)) {
      if (!inFence) {
        result.codeFences += 1;
        if (/^```mermaid/.test(line)) {
          result.mermaid += 1;
        }
      }
      inFence = !inFence;
      continue;
    }
    if (inFence) {
      continue;
    }
    if (/^## /.test(line)) {
      result.h2 += 1;
    } else if (/^### /.test(line)) {
      result.h3 += 1;
    }
    const anchor = line.match(/^#{1,6} .*\{#([A-Za-z0-9_-]+)\}\s*$/);
    if (anchor) {
      result.anchors.push(anchor[1]);
    }
  }
  return result;
}

function deserializeVitePressFunctions(value) {
  if (Array.isArray(value)) {
    return value.map(deserializeVitePressFunctions);
  }
  if (typeof value === 'object' && value !== null) {
    return Object.keys(value).reduce((acc, key) => {
      acc[key] = deserializeVitePressFunctions(value[key]);
      return acc;
    }, {});
  }
  if (typeof value === 'string' && value.startsWith('_vp-fn_')) {
    return new Function(`return ${value.slice(7)}`)();
  }
  return value;
}

function extractClientSiteData(errors) {
  const indexHtmlPath = path.join(distDir, 'index.html');
  if (!fs.existsSync(indexHtmlPath)) {
    errors.push('Local search check failed: dist/index.html not found');
    return {};
  }
  const html = fs.readFileSync(indexHtmlPath, 'utf8');
  const match = html.match(/window\.__VP_SITE_DATA__=(?:deserializeFunctions\()?JSON\.parse\(("(?:\\.|[^"\\])*")\)\)?;/);
  if (!match) {
    errors.push('Local search check failed: could not locate window.__VP_SITE_DATA__ in dist/index.html');
    return {};
  }
  try {
    const rawSiteData = JSON.parse(JSON.parse(match[1]));
    const siteData = deserializeVitePressFunctions(rawSiteData);
    return siteData;
  } catch (err) {
    errors.push(
      `Local search check failed: client siteData deserialization threw ${err instanceof Error ? err.message : String(err)}`
    );
    return {};
  }
}

async function verifyLocalSearchIndex(errors) {
  const chunksDir = path.join(distDir, 'assets', 'chunks');
  if (!fs.existsSync(chunksDir)) {
    errors.push('Local search check failed: missing chunks');
    return 'missing chunks';
  }
  const siteData = extractClientSiteData(errors);
  const clientMiniSearch = siteData?.themeConfig?.search?.options?.miniSearch ?? {};
  const requiredPages = ['/', '/introduction', '/getting-started', '/concepts', '/scopes',
    '/prefabs-and-molds', '/events', '/lifetimes-and-pooling', '/input-system', '/ai-tools', '/diagnostics',
    '/errors', '/api-and-changelog', '/legacy'];
  const counts = [];
  for (const locale of ['root', 'en']) {
    const prefix = locale === 'en' ? '/en' : '';
    const expectedPages = requiredPages.map(p => prefix + (p === '/' ? (prefix ? '' : '/') : p));
    const file = fs.readdirSync(chunksDir).find(name => name.startsWith('@localSearchIndex' + locale + '.') && name.endsWith('.js'));
    if (!file) { errors.push('Missing search index for ' + locale); continue; }
    const raw = (await import(pathToFileURL(path.join(chunksDir, file)).href)).default;
    const index = MiniSearch.loadJSON(raw, {
      fields: ['title', 'titles', 'text'],
      storeFields: ['title', 'titles'],
      searchOptions: { fuzzy: 0.2, prefix: true, boost: { title: 4, text: 2, titles: 1 }, ...clientMiniSearch.searchOptions },
      ...clientMiniSearch.options,
    });
    const sidebar = siteData.locales?.[locale]?.themeConfig?.sidebar ?? siteData.themeConfig?.sidebar;
    const nav = siteData.locales?.[locale]?.themeConfig?.nav ?? siteData.themeConfig?.nav;
    // Group headings may be shortened in the header; page labels, routes and
    // group membership must still match exactly.
    if (JSON.stringify(nav?.map(group => group.items)) !== JSON.stringify(sidebar?.map(group => group.items))) {
      errors.push('Header/sidebar navigation differs for ' + locale);
    }
    const items = sidebar?.flatMap(group => group.items ?? []) ?? [];
    const expectedGroups = locale === 'en'
      ? ['Introduction', 'The Four Pillars (SPEL)', 'Integrations', 'Validation & Reference']
      : ['はじめに', '4つの機能群（SPEL）', '拡張連携', '検証・リファレンス'];
    const expectedHeaderGroups = locale === 'en'
      ? ['Introduction', 'The Four Pillars', 'Integrations', 'Reference']
      : ['はじめに', '4つの機能群', '拡張連携', 'リファレンス'];
    if (JSON.stringify(nav?.map(group => group.text)) !== JSON.stringify(expectedHeaderGroups)
      || JSON.stringify(sidebar?.map(group => group.text)) !== JSON.stringify(expectedGroups)
      || JSON.stringify(sidebar?.map(group => group.items?.length)) !== JSON.stringify([4, 4, 2, 4])) {
      errors.push('Unexpected navigation grouping for ' + locale);
    }
    for (const [i, item] of items.entries()) {
      const target = resolveDistTarget(item.link);
      if (!target) continue; // Required output and link checks report missing files.
      const html = fs.readFileSync(target, 'utf8');
      for (const [direction, adjacent] of [['prev', items[i - 1]], ['next', items[i + 1]]]) {
        const link = [...html.matchAll(/<a\b([^>]*\bclass="[^"]*\bpager-link\b[^"]*"[^>]*)>([\s\S]*?)<\/a>/g)]
          .find(match => new RegExp('\\bclass="[^"]*\\b' + direction + '\\b').test(match[1]));
        const expectedHref = adjacent ? BASE_PREFIX + adjacent.link.replace(/^\//, '') : undefined;
        const href = link?.[1].match(/\bhref="([^"]+)"/)?.[1];
        const title = link?.[2].match(/<span[^>]*\bclass="title"[^>]*>([\s\S]*?)<\/span>/)?.[1]
          ?.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
        // Root paths may be canonicalized without a trailing slash.
        if (Boolean(link) !== Boolean(adjacent)
          || (adjacent && (normalizeSearchPage(href ?? '/', BASE_PREFIX) !== normalizeSearchPage(expectedHref, BASE_PREFIX)
            || title !== adjacent.text))) {
          errors.push('Footer ' + direction + ' link differs from sidebar for ' + item.link);
        }
      }
    }
    const ranks = sidebarPageOrder(sidebar, BASE_PREFIX);
    if (JSON.stringify([...ranks.keys()]) !== JSON.stringify(expectedPages)) {
      errors.push('Unexpected sidebar order for ' + locale + ': ' + JSON.stringify([...ranks.keys()]));
    }
    const allIds = Object.values(JSON.parse(raw).documentIds);
    const byPage = Map.groupBy(allIds, id => normalizeSearchPage(id, BASE_PREFIX));
    // Every documentation page (not only the early sections) must have index entries.
    for (const page of expectedPages) {
      const ids = byPage.get(page);
      if (!ids?.length) { errors.push('Search index excludes page ' + page); continue; }
      const target = resolveDistTarget(page === '/en' ? 'en/' : page);
      if (!target) { errors.push('No HTML for indexed page ' + page); continue; }
      const html = fs.readFileSync(target, 'utf8');
      const headings = [...html.matchAll(/<h[1-6]\b[^>]*\bid="([^"]+)"/gi)].map(m => m[1]);
      let last = -1;
      for (const id of ids) {
        const fragment = id.split('#')[1];
        if (!fragment) continue;
        let decoded = fragment;
        try { decoded = decodeURIComponent(fragment); } catch {}
        const next = headings.findIndex(h => h === decoded || h === fragment);
        if (next < 0 || next <= last) errors.push('Search section not in document order: ' + id);
        last = next;
      }
    }
    const queries = [
      ['Mold', ['/concepts', '/prefabs-and-molds']],
      ['PooledFactory', ['/prefabs-and-molds']],
      ['Input System', ['/input-system']],
      ['MoldBaker', ['/diagnostics']],
      ['SPELS0097', ['/errors']],
      ['Profiler', ['/api-and-changelog']],
      ['Legacy', ['/legacy']],
    ];
    if (locale === 'root') queries.push(['寿命', ['/concepts', '/lifetimes-and-pooling']],
      ['プーリング', ['/lifetimes-and-pooling']], ['プーリング'.normalize('NFD'), ['/lifetimes-and-pooling']]);
    for (const [query, paths] of queries) {
      const rawHits = index.search(query);
      const hits = orderedSearchResults(index, query, sidebar, BASE_PREFIX);
      const relevance = orderedSearchResults(index, query, sidebar, BASE_PREFIX, 'relevance');
      const pageExplicit = orderedSearchResults(index, query, sidebar, BASE_PREFIX, 'page');
      if (JSON.stringify(relevance.map(h => h.id)) !== JSON.stringify(rawHits.map(h => h.id)) ||
          relevance.some((h, i) => i > 0 && relevance[i - 1].score < h.score)) errors.push('Relevance order differs from MiniSearch: ' + locale + ' ' + query);
      if (JSON.stringify(pageExplicit.map(h => h.id)) !== JSON.stringify(hits.map(h => h.id)) ||
          JSON.stringify(hits.map(h => h.id).sort()) !== JSON.stringify(relevance.map(h => h.id).sort())) errors.push('Search order changed result set: ' + locale + ' ' + query);
      if (hits.length !== rawHits.length) errors.push('Truncated search results: ' + locale + ' ' + query);
      if (!hits.some(h => paths.some(p => normalizeSearchPage(h.id, BASE_PREFIX) === prefix + p))) {
        errors.push('Search does not reach expected page: ' + locale + ' ' + query + ' ' + paths.join(','));
      }
      const positions = hits.map(h => ranks.get(normalizeSearchPage(h.id, BASE_PREFIX)) ?? Infinity);
      if (positions.some((r, i) => i > 0 && positions[i - 1] > r)) errors.push('Search is not in sidebar order: ' + query);
      if (query === 'Mold') {
        if (hits.length <= 16) errors.push('Mold should exercise >16 results for ' + locale);
        counts.push(locale + ': ' + byPage.size + ' pages, Mold ' + hits.length + ' results');
      }
    }
  }
  return counts.join('; ');
}

main().catch((err) => {
  console.error('[verify-build] FATAL:', err);
  process.exit(1);
});
