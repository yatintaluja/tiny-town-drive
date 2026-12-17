// Name gate: no known real place or person name may appear in the sources or the shipped bundle.
// The denylist holds sha256 hashes only, so the repository never contains the names it forbids.
// Run: node scripts/names-gate.mjs [src-dir] [build-dir]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const SRC = process.argv[2] || 'src';
const BUILD = process.argv[3] || 'build';
const hashes = JSON.parse(fs.readFileSync('tests/name-hashes.json', 'utf8'));
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

const files = [
  ...fs.readdirSync(SRC).filter(f => /\.(ts|tsx|css)$/.test(f)).map(f => path.join(SRC, f)),
  ...fs.readdirSync(BUILD).filter(f => /\.(js|css|html)$/.test(f)).map(f => path.join(BUILD, f)),
];

// one-, two- and three-word sequences, lowercased, letters only
const sequences = (text) => {
  const words = text.toLowerCase().replace(/[^a-z0-9\s]+/g, ' ').split(/\s+/).filter(Boolean);
  const out = new Set();
  for (let i = 0; i < words.length; i++) {
    out.add(words[i]);
    if (i + 1 < words.length) out.add(words[i] + ' ' + words[i + 1]);
    if (i + 2 < words.length) out.add(words[i] + ' ' + words[i + 1] + ' ' + words[i + 2]);
  }
  return out;
};

let hits = 0;
for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  const seen = new Set();
  for (const seq of sequences(text)) {
    const h = sha(seq);
    if (hashes[h] && !seen.has(h)) { seen.add(h); hits++; console.log('FAIL ' + file + ' contains a forbidden name (hash ' + h.slice(0, 12) + ')'); }
  }
}
const checked = files.length;
console.log((hits === 0 ? 'PASS' : 'FAIL') + ' ' + hits + ' forbidden names in ' + checked + ' files (' + Object.keys(hashes).length + ' hashes on the denylist)');
process.exit(hits === 0 ? 0 : 1);
