import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import MiniSearch from 'minisearch';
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

  // 2. Verify llms-full.txt includes all 10 pages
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
    const relMd = path.relative(docsDir, mdFile);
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

function extractClientMiniSearchConfig(errors) {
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
    return siteData?.themeConfig?.search?.options?.miniSearch ?? {};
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
    errors.push(`Local search check failed: chunks directory not found at ${chunksDir}`);
    return 'missing chunks';
  }

  const indexFile = fs
    .readdirSync(chunksDir)
    .find((name) => name.startsWith('@localSearchIndexroot.') && name.endsWith('.js'));
  if (!indexFile) {
    errors.push('Local search check failed: @localSearchIndexroot.*.js not found');
    return 'missing index';
  }

  const clientMiniSearch = extractClientMiniSearchConfig(errors);
  const indexModule = await import(pathToFileURL(path.join(chunksDir, indexFile)).href);
  const rawJson = indexModule?.default;
  if (typeof rawJson !== 'string' || rawJson.length === 0) {
    errors.push(`Local search check failed: invalid index payload in ${indexFile}`);
    return 'invalid payload';
  }

  // VPLocalSearchBox.vue と同一のクライアント側オプション構築
  let miniSearch;
  try {
    miniSearch = MiniSearch.loadJSON(rawJson, {
      fields: ['title', 'titles', 'text'],
      storeFields: ['title', 'titles'],
      searchOptions: {
        fuzzy: 0.2,
        prefix: true,
        boost: { title: 4, text: 2, titles: 1 },
        ...(clientMiniSearch?.searchOptions ?? {}),
      },
      ...(clientMiniSearch?.options ?? {}),
    });
  } catch (err) {
    errors.push(
      `Local search check failed: MiniSearch.loadJSON threw ${err instanceof Error ? err.message : String(err)}`
    );
    return 'load error';
  }

  const requiredQueries = [
    { query: 'Mold', expectedPaths: [`${BASE_PREFIX}concepts`, `${BASE_PREFIX}prefabs-and-molds`] },
    { query: 'PooledFactory', expectedPaths: [`${BASE_PREFIX}prefabs-and-molds`] },
    { query: '寿命', expectedPaths: [`${BASE_PREFIX}concepts`, `${BASE_PREFIX}lifetimes-and-pooling`] },
    { query: 'プーリング', expectedPaths: [`${BASE_PREFIX}lifetimes-and-pooling`] },
    { query: 'プーリング'.normalize('NFD'), expectedPaths: [`${BASE_PREFIX}lifetimes-and-pooling`] },
  ];

  const counts = [];
  for (const { query, expectedPaths } of requiredQueries) {
    let hits;
    try {
      hits = miniSearch.search(query);
    } catch (err) {
      errors.push(
        `Local search query '${query}' threw runtime error (check _vp-fn_ self-containment): ${
          err instanceof Error ? err.message : String(err)
        }`
      );
      continue;
    }

    counts.push(`${query}:${hits.length}`);
    if (hits.length === 0) {
      errors.push(`Local search query '${query}' returned 0 results`);
      continue;
    }

    const matchedExpected = hits.some((hit) =>
      expectedPaths.some((prefix) => hit.id === prefix || hit.id.startsWith(`${prefix}#`))
    );
    if (!matchedExpected) {
      errors.push(
        `Local search query '${query}' did not match any expected page (${expectedPaths.join(', ')}); top hits: ${hits
          .slice(0, 3)
          .map((h) => h.id)
          .join(', ')}`
      );
    }
  }

  return counts.slice(0, 4).join(', ');
}

main().catch((err) => {
  console.error('[verify-build] FATAL:', err);
  process.exit(1);
});
