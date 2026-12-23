// End-to-end smoke test: loads the campus in headless Chrome and drives it.
//
//   node tests/smoke.mjs                 run the checks
//   node tests/smoke.mjs --screenshots   also refresh docs/screenshots/
//
// Needs Node 22 or newer, a Chrome or Chromium install, and internet access
// (the page loads Three.js from a CDN). No npm packages.
// Set CHROME=/path/to/chrome if it is not found automatically.

import { spawn, execSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, extname, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const shots = process.argv.includes('--screenshots');
const sleep = ms => new Promise(r => setTimeout(r, ms));

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  for (const name of ['google-chrome', 'chromium', 'chromium-browser']) {
    try { return execSync(`command -v ${name}`).toString().trim(); } catch { /* try the next one */ }
  }
  throw new Error('Chrome not found. Set the CHROME environment variable.');
}

// static file server for the repository
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.jpg': 'image/jpeg' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = join(root, path === '/' ? 'index.html' : path);
  if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403); return res.end(); }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));

const profile = await mkdtemp(join(tmpdir(), 'campus-test-'));
const chrome = spawn(findChrome(), [
  '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
  '--window-size=1600,900', '--hide-scrollbars', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader',
  '--no-first-run', '--no-default-browser-check', 'about:blank',
], { stdio: 'ignore' });

let failed = false;
try {
  let port;
  for (let i = 0; i < 100 && !port; i++) {
    await sleep(100);
    try { port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; } catch { /* not ready */ }
  }
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad; });

  let next = 0;
  const waiting = new Map(), errors = [];
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.bad(new Error(m.error.message)) : w.ok(m.result); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((ok, bad) => { waiting.set(++next, { ok, bad }); ws.send(JSON.stringify({ id: next, method, params })); });
  const run = async fn => {
    const r = await send('Runtime.evaluate', { expression: `(${fn})()`, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception.description);
    return r.result.value;
  };
  const check = (label, ok, detail = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  ' + detail : ''}`); if (!ok) failed = true; };

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/` });
  let loaded = false;
  for (let i = 0; i < 180 && !loaded; i++) {
    await sleep(1000);
    loaded = await run(() => !!window.__campus && !document.getElementById('loading'));
  }
  check('page loads', loaded, errors[0] || '');
  if (!loaded) throw new Error('page did not load');

  const shoot = async (name, setup) => {
    if (!shots) return;
    await run(setup);
    await sleep(2500);
    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
    await writeFile(join(root, 'docs/screenshots', `${name}.jpg`), Buffer.from(data, 'base64'));
    console.log(`      saved docs/screenshots/${name}.jpg`);
  };
  await shoot('overview', () => {});
  await shoot('main-gate', () => { const c = window.__campus; c.go(c.places.find(p => p.key === 'gate').view, true); });
  await shoot('explore', () => {
    const c = window.__campus; c.setWalk(true);
    [...document.querySelectorAll('#places button')].find(b => b.textContent === 'Main gate').click();
  });
  await shoot('inside', () => {
    const c = window.__campus, d = c.doors.find(d => /C-block/.test(d.b.n)); c.goInside(d);
    const room = c.interiors.get(d).rooms.find(r => r.f === 0 && r.type === 'Classroom');
    const [x, y] = d.F.p((room.x0 + room.x1) / 2 + 2.5, Math.min(room.za, room.zb) + 1.6);
    const [tx, ty] = d.F.p(room.x0, (room.za + room.zb) / 2);
    c.me.x = x; c.me.y = y; c.face(Math.atan2(-(tx - x), ty - y)); document.getElementById('eyes').click();
  });
  await run(() => { const c = window.__campus; if (document.getElementById('eyes').getAttribute('aria-pressed') === 'true') document.getElementById('eyes').click(); c.setWalk(true); });

  // every building: go in, walk out, walk back in, climb to the top floor and come down
  const buildings = await run(() => window.__campus.doors.length);
  const broken = [];
  for (let i = 0; i < buildings; i++) {
    const r = await run(`() => {
      const c = window.__campus, d = c.doors[${i}], step = n => { for (let k = 0; k < n; k++) c.step(.02); };
      c.goInside(d); step(10);
      const it = c.interiors.get(d), F = d.F, out = { name: d.b.n };
      out.inside = !!c.buildingAt(c.me.x, c.me.y);
      c.keys.KeyS = true; step(380); c.keys.KeyS = false; out.left = !c.buildingAt(c.me.x, c.me.y);
      c.keys.KeyW = true; step(300); c.keys.KeyW = false; out.returned = !!c.buildingAt(c.me.x, c.me.y);
      if (it.stair) {
        const s = it.stair, mid = (s.x0 + s.x1) / 2;
        const depth = () => (c.me.x - F.cx) * Math.sin(F.a) - (c.me.y - F.cy) * Math.cos(F.a);
        const flight = (from, heading, done) => {
          [c.me.x, c.me.y] = F.p(mid, from); c.me.vx = c.me.vy = 0; c.face(heading);
          c.keys.KeyW = true; for (let k = 0; k < 300 && !done(); k++) c.step(.02); c.keys.KeyW = false; step(20);
        };
        c.me.z = .45;
        for (let f = 1; f < d.floors; f++) flight(s.za + .5, Math.atan2(d.nx, -d.ny), () => depth() < s.zb - .5);
        out.top = Math.abs(c.me.z - (.45 + (d.floors - 1) * 3.6)) < .05;
        for (let f = 1; f < d.floors; f++) flight(s.zb - .5, Math.atan2(-d.nx, d.ny), () => depth() > s.za + .5);
        out.bottom = Math.abs(c.me.z - .45) < .05;
      }
      return out;
    }`);
    if (Object.values(r).includes(false)) broken.push(r);
  }
  check(`doors and stairs in ${buildings} buildings`, !broken.length, broken.length ? JSON.stringify(broken) : '');

  // random walking indoors and out: never inside a wall, never below ground
  const walk = await run(() => {
    const c = window.__campus, places = [...document.querySelectorAll('#places button')];
    const keys = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'ShiftLeft'];
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let worst = 0, invalid = 0;
    for (let j = 0; j < 60; j++) {
      if (rnd() < .25) places[rnd() * places.length | 0].click();
      else if (rnd() < .4) c.goInside(c.doors[rnd() * c.doors.length | 0]);
      c.face(rnd() * 6.3);
      for (const k of keys) c.keys[k] = rnd() < (k === 'KeyW' ? .85 : .2);
      for (let i = 0; i < 60; i++) { c.step(.05); worst = Math.max(worst, c.depth()); if (!Number.isFinite(c.me.x + c.me.y + c.me.z) || c.me.z < -.01) invalid++; }
    }
    for (const k of keys) c.keys[k] = false;
    return { worst, invalid };
  });
  check('random walk stays out of walls', walk.worst < .1 && !walk.invalid, `worst overlap ${walk.worst.toFixed(3)} m`);

  const goal = await run(() => {
    const c = window.__campus, F = c.field.F;
    [...document.querySelectorAll('#places button')].find(b => b.textContent === 'Play football').click();
    Object.assign(c.ball, { x: F.cx, y: F.cy, z: .17, vx: 0, vy: 0, vz: 0, wait: 0 });
    for (let i = 0; i < 5; i++) c.step(.05);
    c.face(Math.atan2(-Math.cos(F.a), Math.sin(F.a)));
    c.keys.KeyW = true;
    for (let i = 0; i < 200 && Math.hypot(c.ball.x - c.me.x, c.ball.y - c.me.y) > 1.4; i++) c.step(.02);
    c.keys.KeyF = true; c.step(.02); c.keys.KeyF = false; c.keys.KeyW = false;
    for (let i = 0; i < 300; i++) { c.step(.02); if (c.ball.wait > 0) return true; }
    return false;
  });
  check('football can be kicked into the goal', goal);
  check('no uncaught errors', !errors.length, errors[0] || '');
  ws.close();
} catch (error) {
  console.error(error.message);
  failed = true;
} finally {
  chrome.kill();
  server.close();
  await sleep(500);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
process.exit(failed ? 1 : 0);
