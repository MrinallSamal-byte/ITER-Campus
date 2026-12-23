// Fast checks that need no browser: the app's script parses and the map data is sane.
import { readFile, writeFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import vm from 'node:vm';

const root = resolve(import.meta.dirname, '..');
const read = name => readFile(join(root, name), 'utf8');
const fail = message => { console.error(`FAIL  ${message}`); process.exit(1); };

const html = await read('index.html');
const script = html.match(/<script type="module">([\s\S]*?)<\/script>/);
if (!script) fail('index.html has no module script');
const temp = join(tmpdir(), `campus-check-${process.pid}.mjs`);
await writeFile(temp, script[1]);
try { execFileSync(process.execPath, ['--check', temp], { stdio: 'inherit' }); }
catch { fail('the script in index.html does not parse'); }
finally { await rm(temp, { force: true }); }
console.log('PASS  index.html script parses');

const sandbox = { window: {} };
vm.runInNewContext(await read('data.js'), sandbox);
const site = sandbox.window.SITE;
if (!site) fail('data.js does not define window.SITE');
for (const key of ['campus', 'buildings', 'roads', 'areas', 'gate']) if (!site[key]?.length) fail(`data.js is missing ${key}`);
for (const b of site.buildings) {
  if (!b.n || b.p.length < 3 || !b.p.every(p => p.every(Number.isFinite))) fail(`bad building outline: ${b.n}`);
}
console.log(`PASS  data.js: ${site.buildings.length} buildings, ${site.roads.length} roads`);
