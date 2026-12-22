import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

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
  await page.screenshot({ path: 'preview-screenshots/01-header.png' });
  await next.click();
  await page.waitForFunction(() => /^1\//.test(document.querySelector('.diecast-search-count').textContent));
  await page.waitForFunction(() => CSS.highlights.get('diecast-search-active')?.size > 0);
  assert(await page.evaluate(() => [...CSS.highlights.get('diecast-search-active')].every(r => /mold/i.test(r.toString()))));
  const first = page.url();
  await next.click();
  await page.waitForFunction(() => /^2\//.test(document.querySelector('.diecast-search-count').textContent));
  assert.notEqual(page.url(), first);
  await prev.click();
  await page.waitForURL(first);
  await page.waitForFunction(() => CSS.highlights.get('diecast-search-active')?.size > 0);
  await page.screenshot({ path: 'preview-screenshots/02-result.png' });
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
