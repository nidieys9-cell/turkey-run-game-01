// Development-only screenshot + playtest harness (never shipped in game/).
// Serves game/ on localhost, drives chrome-headless-shell over CDP, and
// either captures a ?shot= scene or plays the game with synthetic keys.
//   node tools/shots.mjs shot        # all shots from shots.json
//   node tools/shots.mjs playtest    # load, start, jump a few times, report
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GAME = path.join(ROOT, 'game');
const CHROME = '/home/hatch/workspace/makefun/browsers/chrome-headless-shell-linux64/chrome-headless-shell';
const FALLBACK_CHROME = '/opt/meta-chromium/chrome';
const PORT = 8931;
const CDP_PORT = 9333;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function serve() {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    let p = decodeURIComponent(url.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(GAME, path.normalize(p));
    if (!file.startsWith(GAME)) {
      res.writeHead(403);
      res.end();
      return;
    }
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('nf');
        return;
      }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  }).listen(PORT, '127.0.0.1');
}

class Cdp {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.events = [];
    this.ws.onmessage = (m) => {
      const msg = JSON.parse(m.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    };
  }

  ready() {
    return new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true });
    if (r.exceptionDetails) throw new Error(`eval failed: ${JSON.stringify(r.exceptionDetails)}`);
    return r.result.value;
  }

  close() {
    this.ws.close();
  }
}

async function connectPage() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Not up yet.
    }
    await sleep(250);
  }
  throw new Error('CDP did not come up');
}

async function launch() {
  const chrome = fs.existsSync(CHROME) ? CHROME : FALLBACK_CHROME;
  const child = spawn(chrome, [
    '--headless',
    '--no-sandbox',
    '--disable-gpu',
    `--remote-debugging-port=${CDP_PORT}`,
    '--window-size=1280,720',
    '--hide-scrollbars',
    'about:blank',
  ], { stdio: 'ignore' });
  const wsUrl = await connectPage();
  const cdp = new Cdp(wsUrl);
  await cdp.ready();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  return { child, cdp };
}

async function waitReady(cdp, timeoutMs = 30000) {
  const start = Date.now();
  for (;;) {
    const ready = await cdp.eval('window.__shotReady === true').catch(() => false);
    if (ready) return true;
    if (Date.now() - start > timeoutMs) return false;
    await sleep(200);
  }
}

function externalRequests(cdp) {
  return cdp.events.filter(
    (e) => e.method === 'Network.requestWillBeSent' && !String(e.params.request.url).startsWith('http://127.0.0.1'),
  );
}

function consoleErrors(cdp) {
  return cdp.events.filter(
    (e) => e.method === 'Runtime.exceptionThrown'
      || (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error'),
  );
}

async function shotAll() {
  const shots = JSON.parse(fs.readFileSync(path.join(ROOT, 'shots.json'), 'utf8'));
  const server = serve();
  const { child, cdp } = await launch();
  try {
    for (const s of shots) {
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html${s.query}` });
      const ok = await waitReady(cdp);
      if (!ok) throw new Error(`shot ${s.name} never became ready`);
      await sleep(300);
      const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      const out = path.join(ROOT, 'screenshots', s.name);
      fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
      const size = fs.statSync(out).size;
      console.log(`${s.name}: ${size} bytes${size > 262144 ? '  OVER 256KiB!' : ''}`);
    }
    const ext = externalRequests(cdp);
    const errs = consoleErrors(cdp);
    console.log(`external requests: ${ext.length}${ext.length ? ` ${JSON.stringify(ext.map((e) => e.params.request.url))}` : ''}`);
    console.log(`console errors: ${errs.length}${errs.length ? ` ${JSON.stringify(errs)}` : ''}`);
  } finally {
    cdp.close();
    child.kill();
    server.close();
  }
}

async function key(cdp, type, code, keyName) {
  await cdp.send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: keyName === ' ' ? 32 : 0 });
}

async function playtest() {
  const server = serve();
  const { child, cdp } = await launch();
  try {
    await cdp.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/index.html?seed=7` });
    await sleep(1500);
    console.log('status on load:', await cdp.eval('document.getElementById("status").textContent'));
    await key(cdp, 'keyDown', 'Space', ' ');
    await key(cdp, 'keyUp', 'Space', ' ');
    await sleep(3000);
    console.log('status after start:', await cdp.eval('document.getElementById("status").textContent'));
    // Jump a few times while running.
    for (let i = 0; i < 4; i += 1) {
      await key(cdp, 'keyDown', 'Space', ' ');
      await key(cdp, 'keyUp', 'Space', ' ');
      await sleep(900);
    }
    console.log('status after play:', await cdp.eval('document.getElementById("status").textContent'));
    await sleep(2000);
    const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
    fs.writeFileSync('/tmp/gobble-playtest.jpg', Buffer.from(shot.data, 'base64'));
    console.log('live play frame: /tmp/gobble-playtest.jpg');
    const ext = externalRequests(cdp);
    const errs = consoleErrors(cdp);
    console.log(`external requests: ${ext.length}${ext.length ? ` ${JSON.stringify(ext.map((e) => e.params.request.url))}` : ''}`);
    console.log(`console errors: ${errs.length}`);
    for (const e of errs) console.log(JSON.stringify(e).slice(0, 500));
  } finally {
    cdp.close();
    child.kill();
    server.close();
  }
}

const mode = process.argv[2];
if (mode === 'shot') await shotAll();
else if (mode === 'playtest') await playtest();
else {
  console.log('usage: node tools/shots.mjs shot|playtest');
  process.exit(2);
}
