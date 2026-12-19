// Phone test for the shipped page in build/.
//
// The game is played with two thumbs on a phone, so that is how this drives it:
// a 390x844 page with touch on, taps and drags made with fingers, and checks that
// fail when the behaviour breaks rather than when an element stops existing.
//
// Run: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const BUILD_DIR = fileURLToPath(new URL('../build/', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

let server, browser, baseUrl;

before(async () => {
  server = createServer(async (req, res) => {
    const path = decodeURIComponent(req.url.split('?')[0]);
    const file = join(BUILD_DIR, path === '/' ? 'index.html' : path.replace(/^\//, ''));
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch({
    args: ['--enable-unsafe-swiftshader'],
    executablePath: process.env.CHROME_PATH || undefined,
  });
});

after(async () => {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
});

async function startMenu() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(baseUrl, { waitUntil: 'load' });
  await page.waitForSelector('.td-menu', { timeout: 15000 });
  return { page, errors };
}

async function startGame() {
  // isMobile matters: without it the page lays out at a desktop width and every
  // phone measurement below would be taken at the wrong size.
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(baseUrl, { waitUntil: 'load' });
  await page.waitForSelector('.td-menu', { timeout: 15000 });
  await page.getByRole('button', { name: /Play/ }).first().tap();
  await page.waitForSelector('.td-bar2', { timeout: 15000 });
  await page.waitForTimeout(1500);
  return { page, errors };
}

test('the tool buttons never cover the map', async () => {
  // The map is painted on the canvas, so a button on top of it is invisible in the
  // DOM and a child loses the arrow that shows where they are. Compare the two
  // rectangles the way they are actually painted.
  const { page, errors } = await startGame();
  const boxes = await page.evaluate(() => {
    const g = window.__g;
    const stage = document.querySelector('.td-stage');
    const bar = document.querySelector('.td-bar2');
    if (!g || !g.hudMap || !stage || !bar) return null;
    const sr = stage.getBoundingClientRect();
    const br = bar.getBoundingClientRect();
    const m = g.hudMap();
    return {
      map: { left: m.x - m.r, right: m.x + m.r, top: m.y - m.r, bottom: m.y + m.r },
      bar: { left: br.left - sr.left, right: br.right - sr.left, top: br.top - sr.top, bottom: br.bottom - sr.top },
    };
  });
  assert.ok(boxes, 'the stage, the tool buttons or the map box was missing');
  const w = Math.min(boxes.map.right, boxes.bar.right) - Math.max(boxes.map.left, boxes.bar.left);
  const h = Math.min(boxes.map.bottom, boxes.bar.bottom) - Math.max(boxes.map.top, boxes.bar.top);
  assert.ok(
    !(w > 0 && h > 0),
    `the tool buttons sit on the map: ${Math.round(w)}x${Math.round(h)}px of overlap, map ${JSON.stringify(boxes.map)}, buttons ${JSON.stringify(boxes.bar)}`,
  );
  assert.deepEqual(errors, [], 'the page threw while starting the game');
  await page.close();
});

test('every tool in the open toolbar can be tapped', async () => {
  // The toolbar holds fourteen tools in a phone-sized stage. Most of them used to
  // fall outside it, so Phone and Save game could not be reached at all.
  const { page, errors } = await startGame();
  await page.getByRole('button', { name: 'Toolbar' }).tap();
  await page.waitForTimeout(400);
  const report = await page.evaluate(() => {
    const bar = document.querySelector('.td-bar2');
    const stage = document.querySelector('.td-stage');
    const sr = stage.getBoundingClientRect();
    const bad = [];
    for (const button of bar.querySelectorAll('button')) {
      const r = button.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const reachable = hit === button || button.contains(hit);
      const inside = r.top >= sr.top - 1 && r.bottom <= sr.bottom + 1 && r.left >= sr.left - 1 && r.right <= sr.right + 1;
      if (!reachable || !inside) {
        bad.push(`${(button.getAttribute('aria-label') || button.innerText).trim().slice(0, 24)}${reachable ? '' : ' is covered'}${inside ? '' : ' is outside the stage'}`);
      }
    }
    return { count: bar.querySelectorAll('button').length, bad };
  });
  assert.ok(report.count >= 10, `the toolbar should offer every tool, it rendered ${report.count}`);
  assert.deepEqual(report.bad, [], `tools a thumb cannot reach: ${report.bad.join(', ')}`);
  assert.deepEqual(errors, [], 'the page threw while opening the toolbar');
  await page.close();
});

test('the phone opens from the toolbar and lists the jobs', async () => {
  // The game's own banner tells a new player "Open the phone for jobs", so the
  // button behind that sentence has to work, and the phone has to open on Jobs.
  const { page, errors } = await startGame();
  await page.getByRole('button', { name: 'Toolbar' }).tap();
  await page.getByRole('button', { name: 'Phone', exact: true }).tap();
  const phone = page.locator('.td-phone');
  await phone.waitFor({ state: 'visible', timeout: 5000 });
  const text = (await phone.innerText()).replace(/\s+/g, ' ');
  assert.match(text, /Jobs/, `the phone opened without a Jobs tab: ${text.slice(0, 80)}`);
  assert.deepEqual(errors, [], 'the page threw while opening the phone');
  await page.close();
});

test('holding GO moves the car', async () => {
  // A touch that does nothing is the worst phone bug there is, so press the way a
  // finger presses and check the car actually went somewhere.
  const { page, errors } = await startGame();
  const before = await page.evaluate(() => window.__g.snapshot());
  const box = await page.getByRole('button', { name: 'Drive' }).boundingBox();
  const opts = { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 };
  await page.evaluate((o) => document.querySelector('button[aria-label="Drive"]').dispatchEvent(new PointerEvent('pointerdown', o)), opts);
  await page.waitForTimeout(1800);
  const during = await page.evaluate(() => window.__g.snapshot());
  await page.evaluate((o) => document.querySelector('button[aria-label="Drive"]').dispatchEvent(new PointerEvent('pointerup', o)), opts);
  const moved = Math.hypot(during.x - before.x, during.y - before.y);
  assert.ok(moved > 20, `holding GO for 1.8s moved the car ${Math.round(moved)} game units`);
  assert.deepEqual(errors, [], 'the page threw while driving');
  await page.close();
});

test('the start menu offers the six ways into the game', async () => {
  // Present, not behaviour: if a way in disappears, this fails before any of the
  // behaviour tests get a chance to explain why nothing could be started.
  const { page, errors } = await startMenu();
  const labels = await page.evaluate(() => [...document.querySelectorAll('.td-menu button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()));
  for (const want of ['Play', 'Story mode', 'Free roam', 'Car picker', 'Save game', 'Settings']) {
    assert.ok(labels.some((l) => l.includes(want)), `the start menu no longer offers "${want}": ${labels.join(', ')}`);
  }
  assert.deepEqual(errors, [], 'the page threw while showing the start menu');
  await page.close();
});

test('the toolbar still holds every tool', async () => {
  // Present: the fourteen tools are the game's controls, and the behaviour tests
  // below only prove the ones they drive. This one notices a tool going missing.
  const { page, errors } = await startGame();
  await page.getByRole('button', { name: 'Toolbar' }).tap();
  await page.waitForTimeout(400);
  const labels = await page.evaluate(() => [...document.querySelectorAll('.td-bar2 button')].map((b) => (b.getAttribute('aria-label') || b.innerText).trim()));
  assert.equal(labels.length, 14, `the toolbar should hold fourteen tools, it holds ${labels.length}: ${labels.join(', ')}`);
  for (const want of ['Menu', 'Car radio', 'Change weather', 'Save game', 'Phone', 'Tilt steering']) {
    assert.ok(labels.some((l) => l === want), `the toolbar lost "${want}": ${labels.join(', ')}`);
  }
  assert.deepEqual(errors, [], 'the page threw while opening the toolbar');
  await page.close();
});
