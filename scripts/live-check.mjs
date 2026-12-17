// O4 on the live side: what the domain serves must equal the committed build, byte for byte.
// Run: node scripts/live-check.mjs [https://tiny-town.yatintaluja.com] [build-dir]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const BASE = (process.argv[2] || 'https://tiny-town.yatintaluja.com').replace(/\/$/, '');
const DIR = process.argv[3] || 'build';
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? '  ' + detail : '')); };

const html = await (await fetch(BASE + '/', { cache: 'no-store' })).text();
const refs = [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].map(m => m[1]);
check('the live page names its assets', refs.length >= 2, refs.join(', '));

for (const ref of refs) {
  const localPath = path.join(DIR, ref);
  if (!fs.existsSync(localPath)) { check('committed build has ' + ref, false); continue; }
  const live = Buffer.from(await (await fetch(BASE + '/' + ref, { cache: 'no-store' })).arrayBuffer());
  const local = fs.readFileSync(localPath);
  check(ref + ' served bytes equal the committed build', sha(live) === sha(local), sha(live).slice(0, 12) + (sha(live) === sha(local) ? '' : ' vs ' + sha(local).slice(0, 12)));
}

const localHtml = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
check('live index.html matches the committed one', html.replace(/\s+$/, '') === localHtml.replace(/\s+$/, ''));

const failed = results.filter(ok => !ok).length;
console.log('\n' + (results.length - failed) + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
