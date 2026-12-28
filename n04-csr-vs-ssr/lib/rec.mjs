// Shared recording helpers for System series labs (copied from lab/n03-autocomplete/record.mjs, 2026-12-28).
// cdp(): a tiny Chrome DevTools Protocol client. recorder(): screencast frames with their own timestamps → CFR 30 fps MP4
// (each frame is held until the browser shows the next one, so a blank or frozen page stays that way on screen).
import {spawn, execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Start headless Chrome on a debugging port; returns {proc, version}. */
export async function chrome(port, extra = []) {
  const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--disable-background-networking', '--disable-component-update', '--hide-scrollbars', '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'lab-rec-'))}`, ...extra, 'about:blank'], {stdio: 'ignore'});
  let version; for (let i = 0; i < 60 && !version; i++) { await sleep(200); try { version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch {} }
  return {proc, version};
}
export const cdp = async (wsUrl) => {
  const ws = new WebSocket(wsUrl); await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const wait = new Map(), subs = [];
  ws.addEventListener('message', (m) => {
    const d = JSON.parse(m.data);
    if (d.id && wait.has(d.id)) { const {res, rej} = wait.get(d.id); wait.delete(d.id); d.error ? rej(new Error(d.error.message)) : res(d.result); }
    else subs.forEach((f) => f(d));
  });
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id; wait.set(i, {res, rej}); ws.send(JSON.stringify({id: i, method, params}));
    setTimeout(() => { if (wait.has(i)) { wait.delete(i); rej(new Error('timeout ' + method)); } }, 30000);
  });
  return {send, on: (f) => subs.push(f), close: () => ws.close()};
};
export const newTab = async (w, h, dpr, port) => {
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {method: 'PUT'})).json();
  const c = await cdp(t.webSocketDebuggerUrl); c.tid = t.id; c.port = port;
  await c.send('Page.enable'); await c.send('Runtime.enable');
  await c.send('Emulation.setDeviceMetricsOverride', {width: w, height: h, deviceScaleFactor: dpr, mobile: false});
  await c.send('Page.bringToFront');
  return c;
};
export const closeTab = async (c) => { c.close(); await fetch(`http://127.0.0.1:${c.port}/json/close/${c.tid}`); };
export const ev = async (c, expression) => {
  const r = await c.send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
  return r.result.value;
};
export const go = async (c, url) => { await c.send('Page.navigate', {url}); await sleep(300); for (let i = 0; i < 100; i++) { if (await ev(c, 'document.readyState') === 'complete') break; await sleep(100); } };
export const until = async (c, expr, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(c, expr)) return true; await sleep(100); } return false; };

// --- recording: screencast frames with their own timestamps → CFR 30 fps MP4 -------------------------------------------
export function recorder(c, name, OUT) {
  const dir = join(OUT, `.frames-${name}`); rmSync(dir, {recursive: true, force: true}); mkdirSync(dir, {recursive: true});
  const frames = []; const marks = {};
  let on = false;
  c.on((d) => {
    if (d.method !== 'Page.screencastFrame' || !on) return;
    const t = d.params.metadata.timestamp; const f = join(dir, `${String(frames.length).padStart(5, '0')}.jpg`);
    writeFileSync(f, Buffer.from(d.params.data, 'base64')); frames.push({f, t});
    c.send('Page.screencastFrameAck', {sessionId: d.params.sessionId}).catch(() => {});
  });
  return {
    marks,
    mark: (k) => { marks[k] = Date.now() / 1000; },
    start: async () => { on = true; marks.start = Date.now() / 1000; await c.send('Page.startScreencast', {format: 'jpeg', quality: 92, everyNthFrame: 1}); },
    stop: async (extraHoldS = 0.5) => {
      marks.end = Date.now() / 1000;
      await c.send('Page.stopScreencast'); await sleep(200); on = false;
      if (!frames.length) throw new Error(`no frames for ${name}`);
      // concat list: each frame lasts until the next one; the last frame lasts until marks.end (+hold)
      const t0 = marks.start;
      let list = '';
      const first = frames[0];
      list += `file '${first.f}'\nduration ${Math.max(0.001, first.t - t0).toFixed(4)}\n`; // what was on screen at start
      frames.forEach((fr, i) => {
        const next = i + 1 < frames.length ? frames[i + 1].t : marks.end + extraHoldS;
        list += `file '${fr.f}'\nduration ${Math.max(0.001, next - fr.t).toFixed(4)}\n`;
      });
      list += `file '${frames[frames.length - 1].f}'\n`;
      writeFileSync(join(dir, 'list.txt'), list);
      const out = join(OUT, `${name}.mp4`);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-vf', 'fps=30,scale=1920:-2:flags=lanczos,format=yuv420p',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-movflags', '+faststart', out]);
      const rel = Object.fromEntries(Object.entries(marks).map(([k, v]) => [k, Math.round((v - t0) * 1000) / 1000]));
      writeFileSync(join(OUT, `${name}.json`), JSON.stringify({clip: name, marks: rel, frames: frames.length, firstFrameT: frames[0].t - t0}, null, 1));
      rmSync(dir, {recursive: true, force: true});
      console.log(`${name}: ${frames.length} frames, ${(marks.end - t0).toFixed(1)} s`);
      return rel;
    },
  };
}

