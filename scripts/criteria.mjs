// O1 gate: every acceptance criterion must have a named check that passed in the last run.
// Run after the other suites: node scripts/criteria.mjs
import fs from 'node:fs';

const doc = fs.readFileSync('ACCEPTANCE.md', 'utf8');
const ids = [...doc.matchAll(/^\s*-\s*\[[ x]\]\s*(TTD-\d{2})/gm)].map(m => m[1]);
const withIds = ids.length;
const lines = doc.split('\n').filter(l => /^\s*-\s*\[[ x]\]/.test(l));
console.log('criteria in ACCEPTANCE.md: ' + lines.length + ', carrying an id: ' + withIds);

let ok = withIds === lines.length;
console.log((ok ? 'PASS' : 'FAIL') + ' every criterion line carries an id');

const paths = ['test-results/unit.json', 'test-results/integration.json'];
const missing = paths.filter(p => !fs.existsSync(p));
if (missing.length) {
  console.log('FAIL no test results at ' + missing.join(', ') + ' - run the suites first');
  process.exit(1);
}
const results = paths.flatMap(p => JSON.parse(fs.readFileSync(p, 'utf8')));
const passing = new Set(results.filter(r => r.ok).map(r => r.id));
const failing = new Set(results.filter(r => !r.ok).map(r => r.id));

const uncovered = ids.filter(id => !passing.has(id) && !failing.has(id));
const red = ids.filter(id => failing.has(id));
console.log((uncovered.length === 0 ? 'PASS' : 'FAIL') + ' every criterion has a check that ran' + (uncovered.length ? ': missing ' + uncovered.join(', ') : ''));
console.log((red.length === 0 ? 'PASS' : 'FAIL') + ' no criterion check failed' + (red.length ? ': ' + red.join(', ') : ''));
ok = ok && uncovered.length === 0 && red.length === 0;
process.exit(ok ? 0 : 1);
