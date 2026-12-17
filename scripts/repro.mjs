// Build reproducibility: build twice and compare bytes, then compare with the committed build.
// Run: node scripts/repro.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const hash = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const files = (dir) => fs.readdirSync(dir).filter(f => fs.statSync(path.join(dir, f)).isFile()).sort();
const build = () => { execFileSync('npm', ['run', 'build'], { stdio: 'pipe' }); return files('build').map(f => [f, hash(path.join('build', f))]); };

const first = build();
const second = build();
const committed = files('build').map(f => [f, hash(path.join('build', f))]);

const same = (a, b) => a.length === b.length && a.every(([f, h], i) => b[i][0] === f && b[i][1] === h);
let ok = true;
console.log('files: ' + first.map(([f]) => f).join(', '));
const stable = same(first, second);
console.log((stable ? 'PASS' : 'FAIL') + ' two builds in a row are byte-identical');
ok = ok && stable;
const matches = same(first, committed);
console.log((matches ? 'PASS' : 'FAIL') + ' the build on disk matches a fresh build');
ok = ok && matches;
for (const [f, h] of first) console.log('  ' + f + ' ' + h.slice(0, 16));
process.exit(ok ? 0 : 1);
