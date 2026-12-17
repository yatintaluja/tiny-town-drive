// Integration tests: real touch input against the built page.
// Run: node scripts/integration.mjs [build-dir]
// Needs: npx playwright install chromium  (once)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium, devices } from 'playwright';

const TARGET = process.argv[2] || 'build';
const ROOT = /^https?:/.test(TARGET) ? null : TARGET;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };

const server = ROOT ? http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, url === '/' ? 'index.html' : url);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}) : null;
if (server) await new Promise(r => server.listen(0, r));
const base = ROOT ? 'http://127.0.0.1:' + server.address().port : TARGET.replace(/\/$/, '');

const results = [];
const check = (id, name, ok, detail = '') => { results.push({ id, name, ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + (detail ? '  ' + detail : '')); };

const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e).slice(0, 160)));

const cdp = await context.newCDPSession(page);
const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1, radiusX: 12, radiusY: 12, force: 1 }] });
const tap = async (x, y) => { await touch('touchStart', x, y); await page.waitForTimeout(90); await touch('touchEnd', 0, 0); await page.waitForTimeout(500); };
const centreOf = (label) => page.evaluate((t) => {
  const el = [...document.querySelectorAll('button')].find(b => {
    const label = b.getAttribute('aria-label') || '';
    return label === t || b.textContent.trim() === t || new RegExp(t).test(b.textContent.trim()) || new RegExp(t).test(label);
  });
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}, label);
const speed = () => page.evaluate(() => (window.__g ? Math.round(Math.abs(window.__g.dbg().v)) : null));

await page.goto(base + '/?play=1', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3000);

const play = await centreOf('Play');
if (play) await tap(play.x, play.y);
await page.waitForTimeout(2000);
check('TTD-02', 'game started', await page.evaluate(() => !!window.__g), 'window.__g present');

// 1. GO accelerates under touch
const go = await centreOf('^GO$');
await touch('touchStart', go.x, go.y);
await page.waitForTimeout(2200);
const vMoving = await speed();
await touch('touchEnd', 0, 0);
check('TTD-05', 'GO accelerates under touch', vMoving > 30, 'v=' + vMoving);

// 2. STOP brakes to zero under touch
await page.waitForTimeout(200);
const stop = await centreOf('^STOP$');
await touch('touchStart', stop.x, stop.y);
await page.waitForTimeout(2600);
const vStopped = await speed();
await touch('touchEnd', 0, 0);
check('TTD-06', 'STOP brakes to a stop under touch', vStopped < 15, 'v=' + vStopped);

// 3. STOP while already stopped is harmless
await tap(stop.x, stop.y);
check('TTD-07', 'STOP while stopped is harmless', (await speed()) === 0, 'v=' + (await speed()));

// 4. Exit is reachable and returns to the card view
const ensureToolbarOpen = async () => {
  const state = await page.evaluate(() => { const b = document.querySelector('.td-bar2'); return !!b && !b.classList.contains('is-collapsed'); });
  if (!state) { const t = await centreOf('^Toolbar$'); if (t) await tap(t.x, t.y); await page.waitForTimeout(900); }
};
await ensureToolbarOpen();
check('TTD-15', 'toolbar opens under touch', await page.evaluate(() => { const b = document.querySelector('.td-bar2'); return !!b && !b.classList.contains('is-collapsed'); }));
const exitProbe = await page.evaluate(() => {
  const el = document.querySelector('button[aria-label="Exit full page"]');
  if (!el) return { found: false };
  const r = el.getBoundingClientRect();
  const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  const bar = el.closest('.td-bar2');
  return { found: true, visibleWithoutScroll: bar ? r.top >= bar.getBoundingClientRect().top && r.bottom <= bar.getBoundingClientRect().bottom : null, hit: top === el || el.contains(top), x: r.left + r.width / 2, y: r.top + r.height / 2 };
});
// TTD-08: a drag on the left half steers. This is the two-thumb gesture a child makes:
// hold GO with one thumb and drag the left half with the other. A car at rest cannot
// turn, so the check proves the car is rolling and that the touch opened the joystick,
// and it says which of those broke when the heading does not move.
const stageBox = await page.evaluate(() => { const c = document.querySelector('canvas'); const r = c.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
const sx = stageBox.x + stageBox.w * 0.25, sy = stageBox.y + stageBox.h * 0.6;
const goBtn2 = await centreOf('^GO$');
const two = (pts) => cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts });
await touch('touchStart', goBtn2.x, goBtn2.y);
await page.waitForTimeout(900);
let rollingSpeed = await speed();
for (let attempt = 0; attempt < 3 && rollingSpeed <= 150; attempt++) { await page.waitForTimeout(500); rollingSpeed = await speed(); }
const headingBefore = await page.evaluate(() => window.__g.dbg().a);
const hold = { x: goBtn2.x, y: goBtn2.y, id: 1, radiusX: 12, radiusY: 12, force: 1 };
await two([hold, { x: sx, y: sy, id: 2, radiusX: 12, radiusY: 12, force: 1 }]);
const joyShown = await page.evaluate(() => !!document.querySelector('.td-joy'));
for (let i = 1; i <= 10; i++) {
  await two([hold, { x: sx + i * 14, y: sy, id: 2, radiusX: 12, radiusY: 12, force: 1 }]);
  await page.waitForTimeout(80);
}
const joyMoved = await page.evaluate(() => { const j = document.querySelector('.td-joy'); if (!j) return false; const r = j.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
const headingMid = await page.evaluate(() => window.__g.dbg().a);
await touch('touchEnd', 0, 0);
await page.waitForTimeout(300);
const headingAfter = await page.evaluate(() => window.__g.dbg().a);
const turned = Math.abs(headingMid - headingBefore) > 0.02;
const why = rollingSpeed <= 150 ? 'car never got rolling, so steering could not show (v=' + rollingSpeed + ')' : !joyShown ? 'touch never opened the joystick, so the gesture did not reach the game' : !joyMoved ? 'joystick opened but never tracked the drag' : 'the drag reached a rolling car and it still did not turn';
check('TTD-08a', 'a drag on the left half opens the joystick', joyShown && joyMoved, 'joystick shown ' + joyShown + ', tracking ' + joyMoved);
check('TTD-08', 'a drag on the left half steers the car', turned && rollingSpeed > 150, 'heading ' + headingBefore.toFixed(2) + ' -> ' + headingMid.toFixed(2) + ' at v=' + rollingSpeed + (turned ? '' : ' | ' + why));

// TTD-17: every visible toolbar row must answer a hit test at its centre.
const rowProbe = await page.evaluate(() => {
  const bar = document.querySelector('.td-bar2');
  if (!bar) return { total: 0, blocked: ['no toolbar'] };
  const br = bar.getBoundingClientRect();
  const rows = [...bar.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); return r.width > 4 && r.height > 4; });
  // a scrolling list is allowed: scroll each row into view first, then hit-test it
  const blocked = rows.filter(b => {
    b.scrollIntoView({ block: 'nearest' });
    const r = b.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !(top === b || b.contains(top));
  }).map(b => (b.getAttribute('aria-label') || b.textContent.trim()).slice(0, 18));
  return { total: rows.length, blocked };
});
check('TTD-17', 'every visible toolbar row answers a hit test', rowProbe.blocked.length === 0, rowProbe.total + ' rows' + (rowProbe.blocked.length ? ', blocked: ' + rowProbe.blocked.join(', ') : ''));

const gap = await page.evaluate(() => {
  const bar = document.querySelector('.td-bar2'); const pads = document.querySelector('.td-controls');
  if (!bar || !pads) return null;
  return Math.round(pads.getBoundingClientRect().top - bar.getBoundingClientRect().bottom);
});
check('TTD-16', 'the toolbar list ends above the drive pads', typeof gap === 'number' && gap >= 0, 'gap ' + gap + 'px');

check('TTD-18', 'Exit exists in play mode', !!exitProbe.found);
check('TTD-19', 'Exit is visible without scrolling the toolbar', exitProbe.visibleWithoutScroll === true);
check('TTD-20', 'Exit answers the hit test at its centre', exitProbe.hit === true);
if (exitProbe.found) {
  const fresh = await page.evaluate(() => { const el = document.querySelector('button[aria-label="Exit full page"]'); el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await tap(fresh.x, fresh.y);
  await page.waitForTimeout(1800);
  const url = page.url();
  check('TTD-21', 'Exit returns to the card view', !/\?play=1/.test(url) && url.startsWith(base), url.replace(base, ''));
}

// 5. Phone back and close
await page.goto(base + '/?play=1', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3000);
const play2 = await centreOf('Play'); if (play2) await tap(play2.x, play2.y);
await page.waitForTimeout(1800);
await ensureToolbarOpen();
const phone = await centreOf('Phone');
if (phone) await tap(phone.x, phone.y);
await page.waitForTimeout(700);
check('TTD-09', 'phone opens under touch', await page.evaluate(() => !!document.querySelector('.td-phone')));
const homes = await page.evaluate(() => { const e = [...document.querySelectorAll('.td-app')].find(x => /Homes/i.test(x.textContent)); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
if (homes) await tap(homes.x, homes.y);
await page.waitForTimeout(700);
check('TTD-13', 'Homes opens under touch', await page.evaluate(() => !!document.querySelector('.td-housegrid')));
const back = await page.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => x.textContent.trim().startsWith('\u25c0 Home')); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
if (back) await tap(back.x, back.y);
await page.waitForTimeout(700);
check('TTD-10', 'phone back returns to the app grid', await page.evaluate(() => !document.querySelector('.td-housegrid') && document.querySelectorAll('.td-app').length > 0));
const close = await page.evaluate(() => { const e = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === '\u2715'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
if (close) await tap(close.x, close.y);
await page.waitForTimeout(700);
check('TTD-11', 'phone closes under touch', await page.evaluate(() => !document.querySelector('.td-phone')));

check('TTD-03', 'no page errors', errors.length === 0, errors.join(' | '));

await browser.close();
if (server) server.close();
fs.mkdirSync('test-results', { recursive: true });
fs.writeFileSync('test-results/integration.json', JSON.stringify(results, null, 1));
const failed = results.filter(r => !r.ok).length;
console.log('\n' + (results.length - failed) + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
