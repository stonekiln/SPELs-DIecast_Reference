import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import MiniSearch from 'minisearch';
import { JA_PAGES } from './generate-llms-txt.mjs';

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
    'getting-started.html',
    'concepts.html',
    'scopes.html',
    'prefabs-and-molds.html',
    'events.html',
    'lifetimes-and-pooling.html',
    'input-system.html',
    'diagnostics.html',
    'api-and-changelog.html',
    'en/index.html',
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

  // 4. Experiment contamination & SSOT terminology audit on Markdown sources
  const forbiddenContamination = [
    'AetherAlmachina',
    'CardBase',
    'CardSpawner',
    'CardLifetime',
    'SkillData',
    'StatusAsset',
    'HandController',
    'ActGauge',
    'ActPointer',
    'PointerSpawner',
    'PointerController',
    'CostManager',
    'CostDisplay',
    'CardSelector',
    'CardDesign',
    'CardInvokeEvent',
    'PlayerCardInput',
    'PlayerMock',
    'UIChildMark',
    'PlayerUIRoot',
    'PlayerUIBinder',
    'EntitySpawner',
    'PoolingComponentUnityTests',
    'ResourceUsageTests',
    'GameEventHubTests',
    'Danmaku',
    'Sokoban',
  ];

  const forbiddenSsotTerms = [
    '両腕',
    '腕B',
    '腕C',
    '基準実装のはしご',
    '校正バッテリー',
    '保留テスト',
    '薄い窓口',
  ];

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

    for (const bad of forbiddenContamination) {
      if (content.includes(bad)) {
        errors.push(`Experiment contamination guard failed in docs/${relMd}: found forbidden identifier '${bad}'`);
      }
    }

    for (const ng of forbiddenSsotTerms) {
      if (content.includes(ng)) {
        errors.push(`SSOT forbidden term guard failed in docs/${relMd}: found '${ng}'`);
      }
    }

    if (relMd !== 'api-and-changelog.md') {
      for (const re of deprecatedApisOutsideMigration) {
        if (re.test(content)) {
          errors.push(`Deprecated pre-0.5.0 API found in active guide docs/${relMd}: matched ${re}`);
        }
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
