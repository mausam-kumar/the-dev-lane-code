// Measures both pages in headless Chrome over CDP, with DevTools' "4× slowdown" CPU and a custom network profile with
// Lighthouse's mobile numbers: 150 ms latency, 1.6 Mbit/s down, 750 kbit/s up (add it in DevTools: Network → throttling →
// Add custom profile). Not the "Slow 4G" preset: its 562.5 ms minimum wait per request hides a 300 ms server.
// RUNS load runs (no clicks, so LCP is not stopped) + RUNS click runs per page; medians in summary.json.
// For each run: TTFB, FCP, LCP, when the 'product-ready' mark fires (page shown AND handlers attached),
// and the first click on "Add to cart" that works (we click every 100 ms from the first paint).
// API_MS list: the same pages with a fast and a slow "database". One trace per page for the DevTools Performance panel.
// usage: npm run build && node capture.mjs [out-dir]   (default ./captures)
import {spawn} from 'node:child_process';
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const here = import.meta.dirname;
const OUT = process.argv[2] ?? join(here, 'captures');
mkdirSync(OUT, {recursive: true});
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 8614, DEBUG_PORT = 9354, RUNS = Number(process.env.RUNS ?? 5), RATE = 4;
const APIS = (process.env.APIS ?? '300,1500').split(',').map(Number);
const PAGES = (process.env.PAGES ?? 'csr,ssr').split(',');
const DISTS = (process.env.DISTS ?? 'dist,dist-light').split(','); // typical JavaScript size, and small
const NET = {offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const started = []; const stopAll = () => { for (const p of started.reverse()) { try { p.kill('SIGTERM'); } catch {} } };
process.on('exit', stopAll); process.on('SIGINT', () => process.exit(1));

const profile = mkdtempSync(join(tmpdir(), 'n04-chrome-'));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${DEBUG_PORT}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions',
  '--disable-background-networking', '--disable-component-update', `--user-data-dir=${profile}`, 'about:blank'], {stdio: 'ignore'}); started.push(chrome);
let version; for (let i = 0; i < 50 && !version; i++) { await sleep(200); try { version = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/version`)).json(); } catch {} }
const cdp = async (wsUrl) => {
  const ws = new WebSocket(wsUrl); await new Promise((r) => ws.addEventListener('open', r));
  let id = 0; const wait = new Map(), on = [];
  ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { const {res, rej} = wait.get(d.id); wait.delete(d.id); d.error ? rej(new Error(d.error.message)) : res(d.result); } else on.forEach((f) => f(d)); });
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; wait.set(i, {res, rej}); ws.send(JSON.stringify({id: i, method, params})); setTimeout(() => { if (wait.has(i)) { wait.delete(i); rej(new Error('timeout ' + method)); } }, 30000); });
  return {send, on: (f) => on.push(f), close: () => ws.close()};
};
const newTab = async () => { const t = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/new?about:blank`, {method: 'PUT'})).json(); const c = await cdp(t.webSocketDebuggerUrl); c.tid = t.id; return c; };
const closeTab = async (c) => { c.close(); await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/close/${c.tid}`); };
const evalJ = async (c, expr) => (await c.send('Runtime.evaluate', {expression: expr, returnByValue: true, awaitPromise: true})).result.value;
const med = (a) => { const b = a.filter((x) => x != null).sort((x, y) => x - y); return b.length ? (b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2) : null; };
const r0 = (x) => (x == null ? null : Math.round(x));

// runs in the page before any of its code: keep LCP entries and paint times
const OBSERVE = `window.__lab = {lcp: [], clicks: []};
new PerformanceObserver((l) => { for (const e of l.getEntries()) __lab.lcp.push({t: e.startTime, el: e.element ? e.element.tagName + (e.element.className ? '.' + e.element.className : '') : e.url}); }).observe({type: 'largest-contentful-paint', buffered: true});`;

async function run(page, trace, clicks) {
  const c = await newTab();
  await c.send('Page.enable'); await c.send('Runtime.enable'); await c.send('Network.enable');
  await c.send('Network.setCacheDisabled', {cacheDisabled: true});
  await c.send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 800, deviceScaleFactor: 1, mobile: false});
  await c.send('Page.addScriptToEvaluateOnNewDocument', {source: OBSERVE});
  await c.send('Emulation.setCPUThrottlingRate', {rate: RATE});
  await c.send('Network.emulateNetworkConditions', NET);
  const bytes = {}; const urls = {};
  c.on((d) => { if (d.method === 'Network.responseReceived') urls[d.params.requestId] = new URL(d.params.response.url).pathname; if (d.method === 'Network.loadingFinished') bytes[urls[d.params.requestId]] = d.params.encodedDataLength; });
  let chunks = [];
  if (trace) {
    c.on((d) => { if (d.method === 'Tracing.dataCollected') chunks.push(...d.params.value); });
    await c.send('Tracing.start', {transferMode: 'ReportEvents', traceConfig: {includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'v8.execute', 'blink.user_timing', 'loading', 'latencyInfo', 'disabled-by-default-devtools.timeline.frame']}});
    await sleep(300);
  }
  const t0 = Date.now(); // before navigate: Page.navigate returns only when the response starts
  await c.send('Page.navigate', {url: `http://localhost:${PORT}/${page}`});
  // click "Add to cart" every 100 ms as soon as it is on screen; note the first click that changes the button
  let firstWork = null, firstSeen = null, deadClicks = 0, cartShown = null, done = false;
  for (let i = 0; i < 200 && !done && clicks; i++) {
    let s = null;
    try { s = await evalJ(c, `(() => { const b = document.querySelector('.buy'); if (!b) return null; const r = b.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2, txt: b.textContent, now: performance.now()}; })()`); } catch { s = null; } // page is navigating (form post)
    if (s) {
      if (firstSeen == null) firstSeen = s.now; // page clock (like the other numbers)
      if (s.txt.startsWith('In cart')) { cartShown = Date.now() - t0; firstWork = await evalJ(c, '__lab.lastClick ?? null').catch(() => null); done = true; break; }
      try {
        await evalJ(c, '__lab.lastClick = performance.now()');
        await c.send('Input.dispatchMouseEvent', {type: 'mousePressed', x: s.x, y: s.y, button: 'left', clickCount: 1});
        await c.send('Input.dispatchMouseEvent', {type: 'mouseReleased', x: s.x, y: s.y, button: 'left', clickCount: 1});
        deadClicks++;
      } catch {}
    }
    await sleep(100);
  }
  if (!clicks) for (let i = 0; i < 150 && !(await evalJ(c, "performance.getEntriesByName('product-ready').length > 0")); i++) await sleep(100);
  await sleep(1500);
  const m = await evalJ(c, `(() => { const n = performance.getEntriesByType('navigation')[0]; const p = (name) => performance.getEntriesByName(name)[0]?.startTime ?? null;
    return {ttfb: n.responseStart, htmlDone: n.responseEnd, fcp: p('first-contentful-paint'), ready: p('product-ready'), lcp: __lab.lcp.at(-1)?.t ?? null, lcpEl: __lab.lcp.at(-1)?.el ?? null}; })()`);
  if (trace) { const done = new Promise((r) => c.on((d) => d.method === 'Tracing.tracingComplete' && r())); await c.send('Tracing.end'); await done; writeFileSync(join(OUT, `trace-${page.replace(/[?=&]/g, '-')}-api${API}${DIST === 'dist' ? '' : '-light'}.json`), JSON.stringify({traceEvents: chunks})); }
  await closeTab(c);
  return {...Object.fromEntries(Object.entries(m).map(([k, v]) => [k, typeof v === 'number' ? r0(v) : v])), buttonSeen: r0(firstSeen), firstWorkingClick: r0(firstWork), cartShown: r0(cartShown), deadClicks: Math.max(0, deadClicks - 1), bytes};
}

let API; const summary = {meta: {captured: new Date().toISOString(), chrome: version.Browser, cpuSlowdown: RATE, network: {profile: 'Lighthouse mobile numbers (custom)', ...NET}, runs: RUNS,
  label: 'Measured · lab page · CPU 4× slower + 150 ms · 1.6 Mbit/s network · median of ' + RUNS}}; const all = {};
let DIST; for (DIST of DISTS) for (API of APIS) {
  const server = spawn(process.execPath, [join(here, 'server.mjs')], {env: {...process.env, PORT: String(PORT), API_MS: String(API), DIST}, stdio: 'ignore'}); started.push(server);
  await sleep(700);
  for (const page of PAGES) {
    await run(page, false, false); // warm-up (not counted)
    const runs = []; for (let i = 0; i < RUNS; i++) runs.push(await run(page, false, false));
    const cl = []; for (let i = 0; i < RUNS; i++) cl.push(await run(page, false, true));
    if (process.env.TRACES !== '0') await run(page, true, false);
    all[`${page.replace(/[?=&]/g, '-')}-api${API}${DIST === 'dist' ? '' : '-light'}`] = {load: runs, clicks: cl};
    const lk = ['ttfb', 'htmlDone', 'fcp', 'lcp', 'ready'], ck = ['buttonSeen', 'firstWorkingClick', 'cartShown', 'deadClicks'];
    summary[`${page.replace(/[?=&]/g, '-')}-api${API}${DIST === 'dist' ? '' : '-light'}`] = {...Object.fromEntries(lk.map((k) => [k, med(runs.map((r) => r[k]))])), ...Object.fromEntries(ck.map((k) => [k, med(cl.map((r) => r[k]))])), lcpEl: runs[0].lcpEl, bytes: runs[0].bytes};
    console.log(page, API, JSON.stringify(summary[`${page.replace(/[?=&]/g, '-')}-api${API}${DIST === 'dist' ? '' : '-light'}`]));
  }
  server.kill('SIGTERM'); await sleep(300);
}
const NAME = process.env.NAME ?? ''; // NAME=fixes writes summary-fixes.json, so the main summary stays
writeFileSync(join(OUT, `summary${NAME ? '-' + NAME : ''}.json`), JSON.stringify(summary, null, 1));
writeFileSync(join(OUT, `runs${NAME ? '-' + NAME : ''}.json`), JSON.stringify(all, null, 1));
process.exit(0);
