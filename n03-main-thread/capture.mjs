// Main-thread video capture: one headless Chrome over CDP against the local lab server.
// Each build (?v=slow|debounce|yield|worker|virtual|best) is opened in a fresh tab with a 4× CPU slowdown
// (Emulation.setCPUThrottlingRate, like DevTools' "4× slowdown"), then "phone case" is typed with trusted key events,
// one key every 120 ms. The page records Event Timing entries (input delay, processing, time to next paint),
// long animation frames, long tasks, and when each search finished. RUNS runs per build; medians in summary.json.
// Also: order.html (task / microtask / rAF order), and one performance trace each for slow and best (open in DevTools).
// usage: node capture.mjs [out-dir]   (default ./captures)
import {spawn} from 'node:child_process';
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] ?? join(here, 'captures');
mkdirSync(OUT, {recursive: true});
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 8613, DEBUG_PORT = 9353, RUNS = Number(process.env.RUNS ?? 5), RATE = 4, KEY_MS = 120, WORD = 'phone case';
const BACKLOG = process.env.BACKLOG === '1', TRACES = (process.env.TRACES ?? 'slow,best').split(',').filter(Boolean);
const BUILDS = (process.env.BUILDS ?? 'slow,debounce,yield,worker,virtual,best').split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const started = []; const stopAll = () => { for (const p of started.reverse()) { try { process.kill(p.pid, 'SIGTERM'); } catch {} } };
process.on('exit', stopAll); process.on('SIGINT', () => process.exit(1));
const server = spawn(process.execPath, [join(here, 'server.mjs')], {env: {...process.env, PORT: String(PORT)}, stdio: 'ignore'}); started.push(server);
const profile = mkdtempSync(join(tmpdir(), 'n03-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${DEBUG_PORT}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  '--disable-background-networking', '--disable-component-update', `--user-data-dir=${profile}`, 'about:blank'], {stdio: 'ignore'}); started.push(chrome);
let version; for (let i = 0; i < 50 && !version; i++) { await sleep(200); try { version = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`)).json(); } catch {} }
const cdp = async (wsUrl) => {
  const ws = new WebSocket(wsUrl); await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const wait = new Map(), on = [];
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { const {res, rej} = wait.get(d.id); wait.delete(d.id); d.error ? rej(new Error(d.error.message)) : res(d.result); } else on.forEach((f) => f(d)); });
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => { const i = ++id; wait.set(i, {res, rej}); ws.send(JSON.stringify(sessionId ? {id: i, method, params, sessionId} : {id: i, method, params})); setTimeout(() => { if (wait.has(i)) { wait.delete(i); rej(new Error('timeout ' + method)); } }, 20000); });
  return {send, on: (f) => on.push(f), close: () => ws.close()};
};
const newTab = async () => { const t = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?about:blank`, {method: 'PUT'})).json(); const c = await cdp(t.webSocketDebuggerUrl); c.tid = t.id; return c; };
const closeTab = async (c) => { c.close(); await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/close/${c.tid}`); };
const evalJ = async (c, expr) => (await c.send('Runtime.evaluate', {expression: expr, returnByValue: true, awaitPromise: true})).result.value;
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? (b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2) : null; };
const r1 = (x) => (x == null ? null : Math.round(x * 10) / 10);

async function typeRun(build, trace) {
  const c = await newTab();
  await c.send('Page.enable'); await c.send('Runtime.enable');
  await c.send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 800, deviceScaleFactor: 1, mobile: false});
  await c.send('Page.navigate', {url: `http://localhost:${PORT}/?v=${build}`});
  for (let i = 0; i < 100 && !(await evalJ(c, 'window.__lab?.ready === true')); i++) await sleep(100);
  await sleep(500);
  await c.send('Emulation.setCPUThrottlingRate', {rate: RATE});
  // try to slow the Web Worker too. Chrome refuses ("only supported for pages"), so the worker runs at full speed;
  // main-thread numbers are not affected. workerThrottled / workerErr record what happened.
  let workerThrottled = 0, workers = [];
  if (build === 'worker' || build === 'best') {
    const sess = [];
    c.on((d) => { if (d.method === 'Target.attachedToTarget' && d.params.targetInfo.type.includes('worker')) sess.push(d.params.sessionId); });
    await c.send('Target.setAutoAttach', {autoAttach: true, waitForDebuggerOnStart: false, flatten: true});
    for (let i = 0; i < 20 && !sess.length; i++) await sleep(100);
    workers = sess;
    for (const sid of sess) { try { await c.send('Emulation.setCPUThrottlingRate', {rate: RATE}, sid); workerThrottled++; } catch (e) { c.workerErr = e.message; } }
  }
  await evalJ(c, "document.getElementById('q').focus()");
  let chunks = [];
  if (trace) {
    c.on((d) => { if (d.method === 'Tracing.dataCollected') chunks.push(...d.params.value); });
    await c.send('Tracing.start', {transferMode: 'ReportEvents', traceConfig: {includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8.execute', 'blink.user_timing', 'loading', 'latencyInfo']}});
    await sleep(300);
  }
  const t0 = Date.now(); const pend = [];
  for (const ch of WORD) {
    const key = ch === ' ' ? {key: ' ', code: 'Space', keyCode: 32} : {key: ch, code: 'Key' + ch.toUpperCase(), keyCode: ch.toUpperCase().charCodeAt(0)};
    // BACKLOG=1: send each key on time without waiting for the page to handle the last one, like a fast human typist
    const down = c.send('Input.dispatchKeyEvent', {type: 'keyDown', text: ch, unmodifiedText: ch, key: key.key, code: key.code, windowsVirtualKeyCode: key.keyCode});
    if (BACKLOG) { pend.push(down); pend.push(c.send('Input.dispatchKeyEvent', {type: 'keyUp', key: key.key, code: key.code, windowsVirtualKeyCode: key.keyCode})); }
    else { await down; await c.send('Input.dispatchKeyEvent', {type: 'keyUp', key: key.key, code: key.code, windowsVirtualKeyCode: key.keyCode}); }
    const next = t0 + KEY_MS * (WORD.indexOf(ch) + 1); await sleep(Math.max(0, next - Date.now()));
  }
  await Promise.allSettled(pend);
  // wait for the final search (the full word) to finish, then a little longer for its paint
  for (let i = 0; i < 300; i++) { const ok = await evalJ(c, `(() => { const l = __lab; return l.finishT.length && l.finishT.at(-1) > l.inputT.at(-1) && document.getElementById('q').value === ${JSON.stringify(WORD)}; })()`); if (ok) break; await sleep(100); }
  await sleep(1200);
  const lab = await evalJ(c, 'JSON.parse(JSON.stringify(__lab))');
  let traceEvents = null;
  if (trace) { const done = new Promise((r) => c.on((d) => d.method === 'Tracing.tracingComplete' && r())); await c.send('Tracing.end'); await done; traceEvents = chunks; }
  await c.send('Emulation.setCPUThrottlingRate', {rate: 1});
  await closeTab(c);
  // per keystroke: the worst Event Timing entry among key events in that keystroke (an "interaction")
  const keyEv = lab.events.filter((e) => ['keydown', 'keypress', 'keyup', 'beforeinput', 'input'].includes(e.name));
  const perKey = lab.inputT.map((t, i) => { const nx = lab.inputT[i + 1] ?? Infinity; const evs = keyEv.filter((e) => e.start >= t - 60 && e.start < nx - 60); return evs.length ? Math.max(...evs.map((e) => e.dur)) : 16; });
  const worstDelay = keyEv.length ? Math.max(...keyEv.map((e) => e.delay)) : 0;
  const lastInput = lab.inputT.at(-1), lastFinish = lab.finishT.filter((t) => t > lastInput).at(-1);
  const loafBlock = lab.loaf.reduce((s, e) => s + e.block, 0);
  return {build, worstKey: Math.max(...perKey), perKey, worstDelay, searches: lab.searches, finished: lab.done, longFrames: lab.loaf.length, longestFrame: lab.loaf.length ? Math.max(...lab.loaf.map((e) => e.dur)) : 0,
    blocking: loafBlock, longTasks: lab.long.length, longestTask: lab.long.length ? Math.max(...lab.long.map((e) => e.dur)) : 0, resultsAfterLastKey: lastFinish ? lastFinish - lastInput : null,
    workerThrottled, workerErr: c.workerErr ?? null, workerTargets: workers.length, parts: lab.parts, counts: lab.counts, workerMs: lab.workerMs ?? null, loaf: lab.loaf, events: keyEv, inputT: lab.inputT, finishT: lab.finishT, traceEvents};
}

const meta = {captured: new Date().toISOString(), chrome: version?.Browser, cpuSlowdown: RATE, word: WORD, keyEveryMs: KEY_MS, runs: RUNS, products: 20000,
  label: `Measured · lab page · ${RATE}× CPU slowdown · median of ${RUNS}`, backlog: BACKLOG};
// order demo (no slowdown)
{ const c = await newTab(); await c.send('Runtime.enable'); await c.send('Page.navigate', {url: `http://localhost:${PORT}/order.html`}); await sleep(1000);
  meta.order = await evalJ(c, 'window.__order'); await closeTab(c); console.log('order', meta.order.join(' | ')); }
const all = {};
for (const b of BUILDS) {
  all[b] = [];
  for (let r = 0; r < RUNS; r++) { const res = await typeRun(b, false); delete res.traceEvents; all[b].push(res);
    console.log(b, r + 1, `worstKey ${r1(res.worstKey)} delay ${r1(res.worstDelay)} longFrames ${res.longFrames} longest ${r1(res.longestFrame)} block ${r1(res.blocking)} results+${r1(res.resultsAfterLastKey)} searches ${res.searches} wthr ${res.workerThrottled}/${res.workerTargets} ${res.workerErr ?? ''} wms ${res.workerMs ? r1(Math.max(...res.workerMs)) : ''}`); }
}
const summary = {meta, builds: {}};
for (const b of BUILDS) { const a = all[b]; summary.builds[b] = Object.fromEntries(['worstKey', 'worstDelay', 'longFrames', 'longestFrame', 'blocking', 'longTasks', 'longestTask', 'resultsAfterLastKey', 'searches', 'finished'].map((k) => [k, r1(med(a.map((x) => x[k] ?? 0)))]));
  summary.builds[b].counts = a[0].counts; summary.builds[b].perKeyMedian = a[0].perKey.map((_, i) => r1(med(a.map((x) => x.perKey[i] ?? 0)))); if (a[0].workerMs) summary.builds[b].workerMsMedian = r1(med(a.flatMap((x) => x.workerMs))); }
writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 1));
writeFileSync(join(OUT, 'runs.json'), JSON.stringify(all));
for (const b of TRACES) { const res = await typeRun(b, true); writeFileSync(join(OUT, `trace-${b}.json`), JSON.stringify({traceEvents: res.traceEvents})); console.log('trace', b, res.traceEvents.length, 'events'); }
console.log(JSON.stringify(summary.builds, (k, v) => (k === 'counts' ? undefined : v), 1));
process.exit(0);
