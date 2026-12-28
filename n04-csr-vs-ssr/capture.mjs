// Measures both versions on a simulated slow phone: CPU 4× slower, a slow mobile network (150 ms extra delay per request,
// 1.6 Mbit/s down, 0.75 Mbit/s up). For each load: when the product title is first on screen (element timing),
// first contentful paint, and when the "Add to cart" button works. RUNS loads per version, median.
// usage: node capture.mjs [out-dir]   (default ./captures)
import {spawn} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chrome, newTab, closeTab, ev, sleep} from './lib/rec.mjs';
const here = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] ?? join(here, 'captures'); mkdirSync(OUT, {recursive: true});
const PORT = 8624, DEBUG = 9371, RUNS = Number(process.env.RUNS ?? 5);
export const NET = {offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8};
const server = spawn(process.execPath, [join(here, 'server.mjs')], {env: {...process.env, PORT: String(PORT)}, stdio: 'ignore'});
const {proc, version} = await chrome(DEBUG);
process.on('exit', () => { server.kill(); proc.kill(); });
await sleep(500);
const runs = {csr: [], ssr: []};
for (let r = 0; r < RUNS; r++) for (const mode of ['csr', 'ssr']) {
  const c = await newTab(1280, 800, 1, DEBUG);
  await c.send('Network.enable'); await c.send('Network.setCacheDisabled', {cacheDisabled: true});
  await c.send('Network.emulateNetworkConditions', NET);
  await c.send('Emulation.setCPUThrottlingRate', {rate: 4});
  await c.send('Page.addScriptToEvaluateOnNewDocument', {source: `window.__t={};new PerformanceObserver(l=>{for(const e of l.getEntries()){if(e.name==='first-contentful-paint')__t.fcp=e.startTime;if(e.identifier==='title')__t.title=e.renderTime||e.loadTime;}}).observe({type:'paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.identifier==='title')__t.title=e.renderTime||e.loadTime;}).observe({type:'element',buffered:true});`});
  await c.send('Page.navigate', {url: `http://127.0.0.1:${PORT}/${mode}`});
  let v; for (let i = 0; i < 200; i++) { await sleep(100); v = await ev(c, 'JSON.stringify({...window.__t, ready: window.__lab?.ready})').catch(() => null); if (v && JSON.parse(v).ready && JSON.parse(v).title) break; }
  await sleep(300); v = JSON.parse(await ev(c, 'JSON.stringify({...window.__t, ready: window.__lab?.ready})'));
  runs[mode].push(v); console.log(mode, r, v);
  await closeTab(c);
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.floor(s.length / 2)]); };
const summary = {meta: {captured: new Date().toISOString(), chrome: version?.Browser, cpuSlowdown: 4, network: NET, runs: RUNS, label: 'Measured · lab page · slow phone (CPU 4× slower, slow network) · median of 5'}};
for (const m of ['csr', 'ssr']) summary[m] = {title: med(runs[m].map((x) => x.title)), fcp: med(runs[m].map((x) => x.fcp)), ready: med(runs[m].map((x) => x.ready))};
writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 1)); writeFileSync(join(OUT, 'runs.json'), JSON.stringify(runs));
console.log(JSON.stringify(summary, null, 1)); process.exit();
