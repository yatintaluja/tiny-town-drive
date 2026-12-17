// Unit tests: pure data and logic checks, no browser.
// Run: node scripts/unit.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const results = [];
const check = (id, name, ok, detail = '') => { results.push({ id, name, ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + (detail ? '  ' + detail : '')); };
const read = (p) => fs.readFileSync(p, 'utf8');

// --- map data -------------------------------------------------------------
const nodes = read('src/citymap-nodes.ts');
const edges = read('src/citymap-edges.ts');
const places = read('src/citymap-places.ts');

const arrayOf = (src, name) => {
  const m = src.match(new RegExp('export const ' + name + '[^=]*=\\s*\\[([\\s\\S]*?)\\];'));
  return m ? m[1].split(',').map(s => s.trim()).filter(Boolean) : null;
};
const KN = arrayOf(nodes, 'KN');
const KE = arrayOf(edges, 'KE');
check('D-01', 'KN parses as a numeric array', !!KN && KN.length > 1000, KN ? KN.length + ' values' : 'not found');
check('D-02', 'KN is x,y pairs', !!KN && KN.length % 2 === 0);
check('D-03', 'KN values are all finite numbers', !!KN && KN.every(v => Number.isFinite(Number(v))));
check('D-04', 'KE parses as a numeric array', !!KE && KE.length > 1000, KE ? KE.length + ' values' : 'not found');
check('D-05', 'KE is a, b, kind triples', !!KE && KE.length % 3 === 0);

const placeNames = [...places.matchAll(/\["([^"]+)"/g)].map(m => m[1]);
check('D-06', '141 places', placeNames.length === 141, placeNames.length + ' places');
check('D-07', 'every place name is non-empty and unique', placeNames.every(n => n.length > 0) && new Set(placeNames).size === placeNames.length);

// --- no real geography ----------------------------------------------------
// SHA-256 of each forbidden term, normalized the same way the sources are:
// lowercase, every run of non-alphanumerics collapsed to a single space.
// The first ten are place and person names; the last three are the third-party
// lookup hosts that TTD-23 checks on its own.
const nameHashes = new Set([
  '4ade384c69817ec0a9374fc7273110bcead1fa58fc457b1803a0380e53ce3c20',
  '3fd195a826d40db0afe0183411f30a4e9107d82c75644a4db5ab421062bab366',
  '8e9177ca98ef097a826950fce977e0477e592b9f1473d1a4a9fa2a83c441d8f2',
  '9d5d7fcf3aa35a4809f92551aed1f26e3beb8532c2ddcb279e07f0e3d410251a',
  '358ef9797663be115bd9285796a7ef781eed1fd50c1ac523d2a1daae944f7fbf',
  '09bc5255f2ca5b9068957b39bdd0c4a8ae1586bca79ce965dcbeb5d84a9b74f1',
  '42356a7e4bb51373a1373c256f80a9b980a722d01f55efd4f615f48ffb6652b5',
  'dd0c28d969ecef7145a7fdbe2ce324fa96ba56c60a0b2bf71fd76a3b4c39806f',
  'bd0d77fc01056636513eb32871aed23a04d586255d0c0928b9c9d874acd777c5',
  '5f40aeecabdbfad7ee6d876f61138658647b137df540c342453020057a5eb7f2',
]);
const hostHashes = new Set([
  'cde8ae9f743c38ee13178932680c4e0a9c8cebfa944808de3c53ef09ab17d245',
  '817008f1de879de95b91bdc5572594c623d93e3f7938bc5267e2f2b19d3e3f4d',
  '4dd24b601ead4bff39d7f75a6119697a73ac27925b3335cb4a4cc124419bc8f5',
]);
const forbiddenHashes = new Set([...nameHashes, ...hostHashes]);
const normalize = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const hashesIn = (text) => {
  const w = normalize(text).split(' ').filter(Boolean);
  const out = new Set();
  for (let n = 1; n <= 3; n += 1) {
    for (let i = 0; i + n <= w.length; i += 1) out.add(w.slice(i, i + n).join(' '));
  }
  return [...out].map((s) => crypto.createHash('sha256').update(s).digest('hex'));
};
const srcFiles = ['src/citymap-nodes.ts', 'src/citymap-edges.ts', 'src/citymap-places.ts', 'src/game.ts', 'src/App.tsx', 'src/streets.ts', 'src/style.css'];
const blob = srcFiles.map(read).join('\n');
const survivors = hashesIn(blob).filter((h) => forbiddenHashes.has(h));
check('TTD-24', 'no real place names or lookups in the sources', survivors.length === 0, survivors.length + ' hashed match(es)');

const coordHits = blob.match(/\b(?:2[0-9]|3[0-9])\.\d{3,}\b|\b(?:7[0-9]|8[0-9])\.\d{3,}\b/g);
check('TTD-24b', 'no latitude/longitude literals in the sources', !coordHits, coordHits ? coordHits.slice(0, 5).join(', ') : '');

// --- logic that can be checked without a browser --------------------------
const game = read('src/game.ts');
const climb = game.match(/alt\s*\+=\s*[^;]*\*\s*dt/);
check('D-08', 'the plane has a climb rule in the source', !!climb, climb ? climb[0].slice(0, 48) : 'not found');

const app = read('src/App.tsx');
const lv = app.match(/LV_XP\s*=\s*\[([^\]]+)\]/);
const lvNums = lv ? lv[1].split(',').map(n => Number(n.trim())) : [];
check('D-09', 'level thresholds are strictly increasing', lvNums.length > 5 && lvNums.every((n, i) => i === 0 || n > lvNums[i - 1]), lvNums.length + ' levels');

// --- the shipped page points at files that exist --------------------------
const html = read('build/index.html');
const refs = [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map(m => m[1].split('?')[0]);
check('D-10', 'build/index.html references files', refs.length >= 2, refs.join(', '));
check('D-11', 'every referenced file exists in build/', refs.every(f => fs.existsSync(path.join('build', f))));

const bundle = fs.readdirSync('build').filter(f => f.endsWith('.js')).map(f => read(path.join('build', f))).join('\n');
const bundleSurvivors = hashesIn(bundle).filter((h) => forbiddenHashes.has(h));
const bundleCoords = bundle.match(/\b(?:2[0-9]|3[0-9])\.\d{4,}\b|\b(?:7[0-9]|8[0-9])\.\d{4,}\b/g);
check('TTD-24c', 'the built bundle carries no real names', bundleSurvivors.length === 0, bundleSurvivors.length + ' hashed match(es)');
check('TTD-24d', 'the built bundle carries no coordinates', !bundleCoords, bundleCoords ? bundleCoords.slice(0, 3).join(', ') : '');
check('TTD-22', 'the air chip text says it is made up', bundle.includes('made up for the game'));
check('TTD-23', 'no weather, map or image host appears in the bundle', !/wikimedia|mapbox|tile\./i.test(bundle) && !hashesIn(bundle).some((h) => hostHashes.has(h)));
check('TTD-25', 'no server save route in the sources', !/save-to-server|\/api\/save|fetch\(['"]\/save/i.test(blob));

// TTD-26: the car must not be able to pivot on the spot. A real car has a tightest turn, so
// the steering model has to cap the yaw rate at v / R_MIN. This reads the numbers straight out
// of src/game.ts and computes the turn radius the model actually produces at 34 km/h, the speed
// a phone player reaches on grass, which is where the "car only rotates" report came from.
const yawLine = (game.match(/(?:const|let) targetYaw = [^\n]*/) || [''])[0];
const spLine = (game.match(/const sp = Math\.min\(1, Math\.abs\(veh\.v\) \/ (\d+)\)/) || [])[1];
const gainM = yawLine.match(/\(([\d.]+) \/ \(1 \+ Math\.abs\(veh\.v\) \/ (\d+)\)\)/);
const capM = game.match(/const yawCap = Math\.abs\(veh\.v\) \/ (\d+(?:\.\d+)?)/);
const capUsed = !!capM && /if \(targetYaw > yawCap\) targetYaw = yawCap; else if \(targetYaw < -yawCap\) targetYaw = -yawCap;/.test(game);
const KMH = 34, v34 = KMH / 0.36;
let radius = null;
if (spLine && gainM) {
  const raw = (Number(gainM[1]) / (1 + v34 / Number(gainM[2]))) * Math.min(1, v34 / Number(spLine));
  const cap = capUsed && capM ? v34 / Number(capM[1]) : Infinity;
  radius = v34 / Math.min(raw, cap);
}
check('TTD-26', 'the car cannot pivot: turn radius at 34 km/h is at least 100 units', radius != null && radius >= 100, radius == null ? 'steering model not found in src/game.ts' : Math.round(radius) + ' units');

fs.mkdirSync('test-results', { recursive: true });
fs.writeFileSync('test-results/unit.json', JSON.stringify(results, null, 1));
const failed = results.filter(r => !r.ok).length;
console.log('\n' + (results.length - failed) + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
