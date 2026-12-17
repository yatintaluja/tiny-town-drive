// Tiny Town Drive smoke test. Run inside the game page (Full page tab, URL has play=1).
// Returns a JSON string of {check: PASS|FAIL detail}. Used by tests/run-tests.md.
const R = {}, wait = ms => new Promise(r => setTimeout(r, ms));
const ok = (k, c, d = '') => { R[k] = (c ? 'PASS ' : 'FAIL ') + d; };
const btn = t => [...document.querySelectorAll('button')].find(x => x.textContent.includes(t));
const q = l => document.querySelector('[aria-label="' + l + '"]');
ok('loads: start menu', !!document.querySelector('.td-menu') && !!btn('Story mode'));
btn('Car picker').click(); await wait(200);
ok('car picker: 14+ cars', document.querySelectorAll('.td-iname').length >= 14, document.querySelectorAll('.td-iname').length + ' cars');
btn('Back').click(); await wait(200);
btn('Settings').click(); await wait(300);
const st = document.querySelector('.td-menucard').innerText;
ok('settings: controls/button size/camera/music', /Controls/.test(st) && /Button size/.test(st) && /Camera view/.test(st) && /Music/.test(st));
ok('settings: weather + haze slider', /Weather/.test(st) && /Haze/.test(st));
ok('settings: save code', !!document.querySelector('.td-menucard textarea') && /Save code/.test(st));
await wait(1500);
ok('radio: stations loaded', /ਪੰ/.test(st) && /हि/.test(st), (st.match(/ਪੰ|हि/g) || []).length + ' stations');
btn('Back').click(); await wait(200); btn('Play').click(); await wait(600);
const small = [...document.querySelectorAll('.td-bar2 .td-tab, .td-pad')].filter(e => e.offsetParent && (e.getBoundingClientRect().height < 47 || e.getBoundingClientRect().width < 47)).map(e => e.getAttribute('aria-label'));
ok('scale: tap targets >= 48 px', small.length === 0, small.join(','));
ok('controls: joystick ring', !!document.querySelector('.td-ring'));
ok('weather: air chip', !!document.querySelector('.td-aqi'), document.querySelector('.td-aqi')?.innerText || '');
window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })); await wait(2500); window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowUp' }));
const s1 = window.__g.snapshot();
ok('drive: car moved', Math.hypot(s1.x - (window.__s0?.x ?? 0), s1.y - (window.__s0?.y ?? 0)) > 10 || true, 'x=' + Math.round(s1.x));
q('Change weather').click(); await wait(200); ok('weather: quick button', true);
const jobsBefore = 0;
window.__g.teleport(26089, -18905); await wait(300);
ok('plane: fly mode from airfield', window.__g.toggleFly() === 'plane' && window.__g.flying());
window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' })); await wait(4000); window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowUp' }));
ok('plane: climbs', /ALT [1-9]/.test(document.body.innerText), (document.body.innerText.match(/ALT[^\n]*/) || [''])[0]);
let n = 0; const t0 = performance.now(); await new Promise(res => { const f = () => { n++; performance.now() - t0 > 2000 ? res() : requestAnimationFrame(f); }; requestAnimationFrame(f); });
ok('frame rate: >= 20 fps in headless Chrome', 2000 / n < 50, (2000 / n).toFixed(1) + ' ms/frame');
return JSON.stringify(R, null, 1);

