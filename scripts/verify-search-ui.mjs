import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';

const base = 'http://127.0.0.1:4173/SPELs-DIecast_Reference/';
const server = spawn(process.execPath, ['node_modules/vitepress/bin/vitepress.js', 'preview', 'docs', '--host', '127.0.0.1', '--port', '4173'], { stdio: 'inherit' });
let browser;
try {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(base)).ok) break; } catch {}
    if (i === 59) throw Error('Preview server did not start');
    await new Promise(r => setTimeout(r, 500));
  }
  await mkdir('preview-screenshots', { recursive: true });
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const referenceMeta = JSON.parse(await readFile('docs/.vitepress/reference-meta.json', 'utf8'));
  const updatedLabel = referenceMeta.updatedAt.slice(0, 16).replace('T', ' ') + ' JST';
  for (const [route, name, label, versionLabel] of [
    ['', 'ja', 'サイト最終更新：', '最新対応版：'],
    ['en/', 'en', 'Site updated:', 'Latest documented version:'],
  ]) {
    await page.goto(base + route);
    const panel = page.locator('.diecast-reference-meta');
    assert.equal(await panel.count(), 1);
    assert((await panel.textContent()).includes(label));
    assert((await panel.textContent()).includes(versionLabel));
    assert.equal(await panel.locator('time').getAttribute('datetime'), referenceMeta.updatedAt);
    assert.equal(await panel.locator('time').textContent(), updatedLabel);
    assert.equal(await panel.locator('strong').textContent(), referenceMeta.latestSupportedVersion);
    await page.screenshot({ path: 'preview-screenshots/00-reference-meta-' + name + '.png' });
    await page.setViewportSize({ width: 390, height: 844 });
    const rect = await panel.boundingBox();
    assert(rect && rect.x >= 0 && rect.x + rect.width <= 390, 'Reference metadata off-screen at mobile width');
    const overflow = await panel.evaluate(el => el.scrollWidth > el.clientWidth + 1);
    assert(!overflow, 'Reference metadata overflows at mobile width');
    await page.setViewportSize({ width: 1440, height: 900 });
  }
  // Desktop collapse expands the content, survives reload and does not
  // change the mobile drawer or route-derived navigation.
  await page.goto(base + 'concepts');
  const sidebar = page.locator('.VPSidebar');
  const toggle = page.locator('.diecast-sidebar-toggle');
  const logo = page.locator('.VPNavBarTitle .logo');
  await toggle.waitFor({ state: 'visible' });
  assert(await sidebar.isVisible());
  const shownContent = await page.locator('.VPContent').evaluate(el => parseFloat(getComputedStyle(el).paddingLeft));
  const searchBeforeToggle = await page.locator('.diecast-search-input').boundingBox();
  const toggleBefore = await toggle.boundingBox();
  const logoBefore = await logo.boundingBox();
  assert(toggleBefore.x + toggleBefore.width <= logoBefore.x, 'Sidebar toggle must be left of the logo');
  await toggle.click();
  await sidebar.waitFor({ state: 'hidden' });
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  const toggleAfter = await toggle.boundingBox();
  const logoAfter = await logo.boundingBox();
  assert(Math.abs(toggleBefore.x - toggleAfter.x) <= 1 && Math.abs(toggleBefore.y - toggleAfter.y) <= 1,
    'Sidebar toggle must stay at the same position');
  assert(toggleAfter.x + toggleAfter.width <= logoAfter.x, 'Hidden-sidebar toggle must be left of the logo');
  const hiddenContent = await page.locator('.VPContent').evaluate(el => parseFloat(getComputedStyle(el).paddingLeft));
  assert(hiddenContent < shownContent, 'Hidden sidebar must release its reserved layout width');
  assert.equal(await page.locator('.VPDocFooter .pager-link').count(), 2);
  assert((await page.locator('.diecast-search-input').boundingBox()).width >= 24);
  assert(searchBeforeToggle.width >= 24);
  await page.screenshot({ path: 'preview-screenshots/00-sidebar-hidden.png' });
  await page.reload();
  await page.waitForFunction(() => document.documentElement.classList.contains('diecast-sidebar-hidden'));
  await sidebar.waitFor({ state: 'hidden' });
  await page.goto(base + 'en/concepts');
  await page.waitForFunction(() => document.documentElement.classList.contains('diecast-sidebar-hidden'));
  assert.equal(await toggle.getAttribute('aria-label'), 'Show sidebar');
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await toggle.isVisible(), false);
  await page.locator('.VPLocalNav button.menu').click();
  await page.locator('.VPSidebar.open').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.VPSidebar.open').waitFor({ state: 'hidden' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await toggle.click();
  await sidebar.waitFor({ state: 'visible' });
  await page.screenshot({ path: 'preview-screenshots/00-sidebar-shown.png' });

  await page.goto(base + 'concepts');
  const input = page.locator('.diecast-search-input');
  const count = page.locator('.diecast-search-count');
  const prev = page.locator('.diecast-search-step').first();
  const next = page.locator('.diecast-search-step').last();
  const details = page.locator('.diecast-search-details');
  await input.fill('Mold');
  await page.waitForFunction(() => /^0\/[1-9]/.test(document.querySelector('.diecast-search-count').textContent));
  assert.equal(await page.locator('.VPLocalSearchBox').count(), 0);
  await page.waitForFunction(() => CSS.highlights.get('diecast-search-match')?.size > 0);
  assert(await page.evaluate(() => [...CSS.highlights.get('diecast-search-match')].every(r => /mold/i.test(r.toString()))));
  const total = Number((await count.textContent()).split('/')[1]);
  assert(total > 16, 'Header must not truncate broad matches to 16 sections');
  await page.screenshot({ path: 'preview-screenshots/01-header.png' });
  // Details must cover exactly the same full result set and page order.
  await details.click();
  const fullModal = page.locator('.VPLocalSearchBox');
  await fullModal.waitFor();
  await page.waitForFunction(n => document.querySelectorAll('.VPLocalSearchBox a.result').length === n, total);
  const orderedUrls = await fullModal.locator('a.result').evaluateAll(links => links.map(a => a.href));
  const tocOrder = ['/', '/introduction', '/getting-started', '/concepts', '/scopes', '/prefabs-and-molds',
    '/events', '/lifetimes-and-pooling', '/input-system', '/ai-tools', '/diagnostics', '/errors', '/api-and-changelog', '/legacy'];
  const pageKey = url => '/' + new URL(url).pathname.split('/SPELs-DIecast_Reference/')[1].replace(/\/$/, '');
  const tocRanks = orderedUrls.map(url => tocOrder.indexOf(pageKey(url)));
  assert(tocRanks.every((r, i) => r >= 0 && (i === 0 || tocRanks[i - 1] <= r)), 'Details must follow sidebar order');
  assert(tocRanks.some(r => r >= 8), 'Broad search must reach the extension/reference pages');
  await page.keyboard.press('Escape');
  await fullModal.waitFor({ state: 'hidden' });
  // From an unselected search, previous wraps to the final result even if it
  // is far beyond the old 16-item cap, and next wraps back to the first.
  await prev.click();
  await page.waitForURL(orderedUrls.at(-1));
  await page.waitForFunction(n => document.querySelector('.diecast-search-count').textContent === n + '/' + n, total);
  await next.click();
  await page.waitForURL(orderedUrls[0]);
  await page.waitForFunction(() => /^1\//.test(document.querySelector('.diecast-search-count').textContent));
  await page.waitForFunction(() => CSS.highlights.get('diecast-search-active')?.size > 0);
  assert(await page.evaluate(() => [...CSS.highlights.get('diecast-search-active')].every(r => /mold/i.test(r.toString()))));
  const first = page.url();
  assert.equal(first, orderedUrls[0]);
  await next.click();
  await page.waitForFunction(() => /^2\//.test(document.querySelector('.diecast-search-count').textContent));
  assert.equal(page.url(), orderedUrls[1]);
  await prev.click();
  await page.waitForURL(first);
  await page.waitForFunction(() => CSS.highlights.get('diecast-search-active')?.size > 0);
  await page.screenshot({ path: 'preview-screenshots/02-result.png' });
  // Sort is configured only inside Details; the header remains unchanged.
  assert.equal(await page.locator('.diecast-search-sort').count(), 0);
  await details.click();
  await fullModal.waitFor();
  const pageOrder = fullModal.locator('.diecast-detail-sort [data-order="page"]');
  const relevanceOrder = fullModal.locator('.diecast-detail-sort [data-order="relevance"]');
  assert.equal(await pageOrder.getAttribute('aria-pressed'), 'true');
  await relevanceOrder.click();
  assert.equal(await relevanceOrder.getAttribute('aria-pressed'), 'true');
  await page.waitForFunction(({ total, first }) => {
    const links = [...document.querySelectorAll('.VPLocalSearchBox a.result')];
    return links.length === total && links[0].href !== first;
  }, { total, first });
  const relevantUrls = await fullModal.locator('a.result').evaluateAll(links => links.map(a => a.href));
  assert.deepEqual([...relevantUrls].sort(), [...orderedUrls].sort());
  assert.notDeepEqual(relevantUrls, orderedUrls);
  await page.keyboard.press('Escape');
  await fullModal.waitFor({ state: 'hidden' });
  assert.equal(page.url(), first);
  assert.equal(await input.inputValue(), 'Mold');
  const relevancePosition = relevantUrls.indexOf(first);
  assert.equal(await count.textContent(), (relevancePosition + 1) + '/' + total);
  await next.click();
  await page.waitForURL(relevantUrls[(relevancePosition + 1) % total]);
  await page.reload();
  await details.click();
  await relevanceOrder.waitFor();
  assert.equal(await relevanceOrder.getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('Escape');
  await fullModal.waitFor({ state: 'hidden' });
  await page.goto(base + 'en/concepts');
  await details.click();
  await relevanceOrder.waitFor();
  assert.equal(await relevanceOrder.getAttribute('aria-pressed'), 'true');
  assert.equal(await relevanceOrder.textContent(), 'Relevance');
  await pageOrder.click();
  assert.equal(await pageOrder.getAttribute('aria-pressed'), 'true');
  await page.keyboard.press('Escape');
  await fullModal.waitFor({ state: 'hidden' });
  await page.goto(base + 'concepts');
  await input.fill('Mold');
  await next.click();
  await page.waitForFunction(() => CSS.highlights.get('diecast-search-active')?.size > 0);
  // Verify native ranges paint in both light and dark mode.
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await page.screenshot({ path: 'preview-screenshots/02-result-dark.png' });
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await details.click();
  const modal = page.locator('.VPLocalSearchBox');
  await modal.waitFor();
  assert.equal(await modal.locator('input').inputValue(), 'Mold');
  await modal.locator('input').fill('EventHub');
  await page.waitForTimeout(300);
  await page.screenshot({ path: 'preview-screenshots/03-details.png' });
  await page.keyboard.press('Escape');
  await modal.waitFor({ state: 'hidden' });
  assert.equal(await input.inputValue(), 'EventHub');
  await input.fill('zzzzqwerty999999');
  await page.waitForFunction(() => document.querySelector('.diecast-search-count').textContent.includes('該当なし'));
  assert(await next.isDisabled());
  await page.waitForFunction(() => !(CSS.highlights.get('diecast-search-match')?.size) && !(CSS.highlights.get('diecast-search-active')?.size));
  await input.fill('');
  await page.waitForFunction(() => !CSS.highlights.has('diecast-search-match') && !CSS.highlights.has('diecast-search-active'));
  await page.goto(base + 'en/concepts');
  await input.fill('Mold');
  await page.waitForFunction(() => /^0\/[1-9]/.test(document.querySelector('.diecast-search-count').textContent));
  await input.press('Enter');
  await page.waitForFunction(() => /^1\//.test(document.querySelector('.diecast-search-count').textContent));
  assert(page.url().includes('/en/'));
  await page.waitForFunction(() => CSS.highlights.get('diecast-search-active')?.size > 0);
  assert(await page.evaluate(() => [...CSS.highlights.get('diecast-search-active')].every(r => r.startContainer.isConnected && r.endContainer.isConnected)));
  // Japanese query: no leftover English ranges after switching locale/query.
  await page.goto(base + 'concepts');
  await input.fill('寿命');
  await page.waitForFunction(() => /^0\/[1-9]/.test(document.querySelector('.diecast-search-count').textContent));
  await next.click();
  await page.waitForFunction(() => CSS.highlights.get('diecast-search-active')?.size > 0);
  assert(await page.evaluate(() => [...CSS.highlights.get('diecast-search-active')].some(r => r.toString().includes('寿命'))));
  await page.screenshot({ path: 'preview-screenshots/05-ja-highlight.png' });
  await page.goto(base + 'en/concepts');
  await input.fill('Mold');
  await page.waitForFunction(() => CSS.highlights.get('diecast-search-match')?.size > 0);

  for (const width of [390, 768, 960, 1100, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const rect = await details.boundingBox();
    const inputRect = await input.boundingBox();
    assert(rect && rect.x + rect.width <= width, 'Details off-screen at ' + width);
    assert(inputRect && inputRect.width >= 24, 'Search field too narrow at ' + width);
    await page.screenshot({ path: 'preview-screenshots/04-en-' + width + '.png' });
  }
  console.log('Search UI navigation, detail sync, empty result, locale and layout passed.');
} finally {
  await browser?.close();
  server.kill();
}
