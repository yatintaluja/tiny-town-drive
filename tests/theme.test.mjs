// Theme test for the shipped page in build/: Light / Dark / Auto.
// Auto follows prefers-color-scheme, a pick persists across reload, the
// control is a 44px target clear of the game stage, text meets AA in both
// modes, and the game still starts in dark with a clean console.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const BUILD_DIR = fileURLToPath(new URL('../build/', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const STAGE = '.td-stage';

let server, browser, baseUrl;
before(async () => {
  server = createServer(async (req, res) => {
    const path = decodeURIComponent(req.url.split('?')[0]);
    const file = join(BUILD_DIR, path === '/' ? 'index.html' : path.replace(/^\//, ''));
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'], executablePath: process.env.CHROME_PATH || undefined });
});
after(async () => { await browser?.close(); await new Promise((resolve) => server.close(resolve)); });

async function open(colorScheme) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // Resource-load errors from the game's pre-existing radio directory fetch
  // are network state, not page errors; everything else must be clean.
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(baseUrl, { waitUntil: 'load' });
  await page.waitForSelector('.theme-toggle button', { timeout: 15000 });
  return { context, page, errors };
}
const theme = (page) => page.evaluate(() => document.documentElement.getAttribute('data-theme'));
const pressed = (page) => page.evaluate(() =>
  [...document.querySelector('.theme-toggle').querySelectorAll('button')]
    .filter((e) => e.getAttribute('aria-pressed') === 'true').map((e) => e.textContent.trim()));

test('auto follows prefers-color-scheme both ways', async () => {
  const dark = await open('dark');
  assert.equal(await theme(dark.page), 'dark');
  assert.deepEqual(await pressed(dark.page), ['Auto']);
  await dark.context.close();
  const light = await open('light');
  assert.equal(await theme(light.page), 'light');
  assert.deepEqual(await pressed(light.page), ['Auto']);
  await light.context.close();
});

test('a pick persists across reload and beats the system scheme', async () => {
  const { context, page, errors } = await open('dark');
  await page.locator('.theme-toggle button[data-theme-choice="light"]').first().click();
  assert.equal(await theme(page), 'light');
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.theme-toggle button');
  assert.equal(await theme(page), 'light', 'light pick did not persist');
  assert.deepEqual(await pressed(page), ['Light']);
  assert.match(await page.evaluate(() => document.cookie), /theme=light/, 'choice cookie not set');
  assert.equal(await page.evaluate(() => localStorage.getItem('theme')), 'light');
  await page.locator('.theme-toggle button[data-theme-choice="dark"]').first().click();
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.theme-toggle button');
  assert.equal(await theme(page), 'dark', 'dark pick did not persist');
  assert.deepEqual(errors, []);
  await context.close();
});

test('toggle is a 44px target clear of the game stage, text meets AA', async () => {
  for (const scheme of ['light', 'dark']) {
    const { context, page } = await open(scheme);
    const check = await page.evaluate((stageSel) => {
      const btns = [...document.querySelector('.theme-toggle').querySelectorAll('button')];
      const pick = document.querySelector('.theme-toggle').getBoundingClientRect();
      const stage = document.querySelector(stageSel)?.getBoundingClientRect();
      const overlap = stage ? Math.max(0, Math.min(pick.bottom, stage.bottom) - Math.max(pick.top, stage.top)) : 0;
      const lum = (rgb) => {
        const [r, g, b] = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map((v) => {
          v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const body = getComputedStyle(document.body);
      const on = btns.find((b) => b.getAttribute('aria-pressed') === 'true');
      const onStyle = getComputedStyle(on);
      return {
        heights: btns.map((b) => Math.round(b.getBoundingClientRect().height)),
        overlap: Math.round(overlap),
        bodyRatio: ratio(body.color, body.backgroundColor),
        pressedRatio: ratio(onStyle.color, onStyle.backgroundColor),
      };
    }, STAGE);
    assert.ok(check.heights.every((h) => h >= 44), `${scheme}: toggle under 44px ${check.heights}`);
    assert.equal(check.overlap, 0, `${scheme}: toggle overlaps the game stage`);
    assert.ok(check.bodyRatio >= 4.5, `${scheme}: body contrast ${check.bodyRatio.toFixed(2)} < AA`);
    assert.ok(check.pressedRatio >= 4.5, `${scheme}: pressed contrast ${check.pressedRatio.toFixed(2)} < AA`);
    await context.close();
  }
});

test('game starts and plays in dark mode with a clean console', async () => {
  const { context, page, errors } = await open('dark');
  assert.equal(await theme(page), 'dark');
  await page.getByRole('button', { name: /Play/ }).first().tap();
  await page.waitForSelector('.td-bar2', { timeout: 15000 });
  await page.waitForTimeout(1200);
  const canvas = await page.evaluate(() => {
    const el = document.querySelector('canvas');
    return el ? { w: el.width, h: el.height } : null;
  });
  assert.ok(canvas && canvas.w > 0 && canvas.h > 0, 'dark mode: canvas has no drawing surface');
  assert.deepEqual(errors, []);
  await context.close();
});
