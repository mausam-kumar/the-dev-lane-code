// The lab server for the "pages built ahead of time" video (SSG and ISR). node:http only, 127.0.0.1 only.
// One made-up product page, built three ways from the same data:
//   /ssr   server-side rendering: the server reads the data (DATA_MS) and builds the page on every visit
//   /ssg   static site generation: the page was built once when the server started ("npm run build"); every visit gets that copy
//   /isr   incremental static regeneration: like /ssg, but a copy older than REVALIDATE_S is rebuilt. The visitor who finds
//          the old copy still gets it at once; the rebuild happens after it, and the next visitor gets the new copy.
//   POST /price?value=2999   change the price in the "database" (for the demo). /ssg changes only after a restart (a new build).
// Each page shows its price, when it was built, and how long the server took to answer (Server-Timing).
// usage: node server.mjs   (PORT=8625, REVALIDATE_S=10 by default)
import {createServer} from 'node:http';
const DATA_MS = 300, REVALIDATE_S = Number(process.env.REVALIDATE_S ?? 10), PORT = Number(process.env.PORT ?? 8625);
const db = {name: 'Nova trail running shoes', price: 3499};
const readData = () => new Promise((r) => setTimeout(() => r({...db}), DATA_MS)); // like a database read
const clock = (d) => d.toLocaleTimeString('en-GB', {hour12: false});
const build = async (mode) => { const p = await readData(); const at = new Date(); return {at, html: (ms) => page(mode, p, at, ms)}; };
const LABEL = {ssr: 'built on every visit (SSR)', ssg: 'built once, ahead of time (SSG)', isr: `built ahead, rebuilt after ${REVALIDATE_S} s (ISR)`};
const page = (mode, p, at, ms) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Shop · ${mode.toUpperCase()}</title><link rel="icon" href="data:,">
<style>body{margin:0;font:22px/1.5 system-ui,sans-serif;background:#fafaf9;color:#1c1917}header{padding:16px 32px;background:#1c1917;color:#fff;font-weight:700}
header small{color:#a8a29e;font-weight:500;margin-left:12px}main{max-width:900px;margin:48px auto;padding:0 32px}h1{font-size:46px;margin:0}
.price{font-size:60px;font-weight:800;margin:8px 0 28px}.box{display:inline-block;margin:0 16px 16px 0;padding:14px 22px;border-radius:14px;background:#fff;border:2px solid #e7e5e4}
.box b{display:block;font-size:30px}</style></head><body><header>Shop<small>${LABEL[mode]}</small></header><main>
<h1>${p.name}</h1><p class="price">₹${p.price.toLocaleString('en-IN')}</p>
<div class="box">Page built at<b>${clock(at)}</b></div><div class="box">Server answered in<b>${ms} ms</b></div></main></body></html>`;
const saved = {ssg: await build('ssg'), isr: await build('isr')}; // the build step: before any visitor comes
let rebuilding = false;
createServer(async (req, res) => {
  const t0 = performance.now(); const url = new URL(req.url, 'http://lab');
  const send = (code, body, type = 'text/html; charset=utf-8') => { res.writeHead(code, {'Content-Type': type, 'Cache-Control': 'no-store'}); res.end(body); };
  if (req.method === 'POST' && url.pathname === '/price') { db.price = Number(url.searchParams.get('value')); return send(200, `price now ${db.price}\n`, 'text/plain'); }
  const mode = url.pathname.slice(1) || 'ssr';
  if (mode === 'ssr') { const b = await build('ssr'); return send(200, b.html(Math.round(performance.now() - t0))); }
  if (mode === 'ssg') return send(200, saved.ssg.html(Math.max(1, Math.round(performance.now() - t0))));
  if (mode === 'isr') {
    const copy = saved.isr; const old = (Date.now() - copy.at) / 1000 > REVALIDATE_S;
    send(200, copy.html(Math.max(1, Math.round(performance.now() - t0))));
    if (old && !rebuilding) { rebuilding = true; saved.isr = await build('isr'); rebuilding = false; }
    return;
  }
  send(404, 'not found', 'text/plain');
}).listen(PORT, '127.0.0.1', () => console.log(`lab on http://localhost:${PORT}/ssr /ssg /isr`));
