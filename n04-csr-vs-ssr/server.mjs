// The lab server for the CSR vs SSR video. node:http only, 127.0.0.1 only, "Cache-Control: no-store" on everything.
//   /csr          client-side rendering: an almost empty HTML page; the browser builds the product with app.js
//   /ssr          server-side rendering: the server builds the product HTML first and sends the full page
//   /api/product  the product data as JSON (used by /csr)
// The server waits DATA_MS before it has the data, in both versions (like reading a database).
// usage: node build.mjs && node server.mjs   (PORT=8614 by default)
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {product, DATA_MS} from './data.mjs';
import {productHtml} from './site/render.js';
const file = (n) => readFileSync(new URL(`./site/${n}`, import.meta.url));
const TYPES = {js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8'};
const getData = () => new Promise((r) => setTimeout(() => r(product), DATA_MS));
const page = (mode, inner) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Shop · ${mode.toUpperCase()}</title><link rel="icon" href="data:,">
<link rel="stylesheet" href="/styles.css"><script type="module" src="/app.js"></script></head>
<body><header>Shop <small>${mode === 'csr' ? 'client-side rendering' : 'server-side rendering'}</small></header>
<main id="app" data-mode="${mode}">${inner}</main></body></html>`;
const PORT = Number(process.env.PORT ?? 8614);
createServer(async (req, res) => {
  const path = new URL(req.url, 'http://lab').pathname;
  const send = (code, type, body) => { res.writeHead(code, {'Content-Type': type, 'Cache-Control': 'no-store'}); res.end(body); };
  if (path === '/' || path === '/csr') return send(200, 'text/html; charset=utf-8', page('csr', ''));
  if (path === '/ssr') { const p = await getData(); return send(200, 'text/html; charset=utf-8', page('ssr', productHtml(p))); }
  if (path === '/api/product') { const p = await getData(); return send(200, 'application/json', JSON.stringify(p)); }
  const m = path.match(/^\/([a-z]+)\.(js|css)$/);
  if (m) { try { return send(200, TYPES[m[2]], file(`${m[1]}.${m[2]}`)); } catch {} }
  send(404, 'text/plain', 'not found');
}).listen(PORT, '127.0.0.1', () => console.log(`lab on http://localhost:${PORT}/csr and /ssr`));
