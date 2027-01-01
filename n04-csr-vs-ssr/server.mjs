// The lab server (node:http only, 127.0.0.1 only). Build first: npm run build.
//   /csr          the CSR page: csr.html as it is (an empty root)
//   /ssr          the SSR page: get the product, render App to HTML, put the data in the page
//   /csr-fast     CSR, but the HTML starts the data request and the photo download right away
//   /ssr?v=mismatch        the page renders the time in the browser too, so server and browser HTML differ
//   /ssr?v=mismatch-fixed  the server makes the time once and sends it with the data
//   /ssr?v=disabled   "Add to cart" is disabled until React has hydrated it
//   /ssr?v=form       "Add to cart" is a real HTML form: it works before hydration (POST /cart)
//   /api/product  the product as JSON
// DIST (default dist): dist = with the rest-of-app stand-in, dist-light = only React + the page.
// API_MS (default 300) = how long "the database" takes, the same for both pages.
import {createServer} from 'node:http';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {extname, join, relative} from 'node:path';
import {gzipSync} from 'node:zlib';
import {product} from './data.mjs';
import {render} from './dist-server/entry-server.js';

const API_MS = Number(process.env.API_MS ?? 300);
const PORT = Number(process.env.PORT ?? 8614);
const dist = join(import.meta.dirname, process.env.DIST ?? 'dist'); // DIST=dist-light: the small-JavaScript build
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.map': 'application/json'};
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const files = new Map(walk(dist).map((p) => ['/' + relative(dist, p), readFileSync(p)]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// "the database": the same wait for the SSR server and for the CSR page's API call
async function getProduct() {
  await sleep(API_MS);
  return product;
}

function send(req, res, body, type) {
  const gz = /gzip/.test(req.headers['accept-encoding'] ?? '') && !type.startsWith('image/');
  const out = gz ? gzipSync(body) : body;
  res.writeHead(200, {'Content-Type': type, 'Content-Length': out.length, 'Cache-Control': 'no-store', ...(gz ? {'Content-Encoding': 'gzip'} : {})});
  res.end(out);
}

const escapeJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const escapeHtml = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://lab');
  if (url.pathname === '/api/product') return send(req, res, Buffer.from(JSON.stringify(await getProduct())), TYPES['.json']);
  if (url.pathname === '/cart' && req.method === 'POST') {
    for await (const _ of req); // read the body (the product id); a real shop would save it here
    // a plain form post (before hydration): send the browser back to the page, now with the item in the cart
    if (req.headers['sec-fetch-mode'] === 'navigate') { res.writeHead(303, {Location: '/ssr?v=form&added=1', 'Cache-Control': 'no-store'}); return res.end(); }
    res.writeHead(204); return res.end(); // fetch from React (after hydration)
  }
  if (url.pathname === '/ssr') {
    const v = url.searchParams.get('v');
    const data = {...(await getProduct()), showTime: v === 'mismatch', cart: v === 'disabled' || v === 'form' ? v : 'click',
      inCart: url.searchParams.has('added') ? 1 : 0, ...(v === 'mismatch-fixed' ? {checkedAt: new Date().toLocaleTimeString('en-IN')} : {})};
    const head = `<title>${escapeHtml(data.name)} · Shop</title>\n    <meta property="og:title" content="${escapeHtml(data.name)}" />\n    <meta property="og:image" content="${data.image}" />`;
    const html = files.get('/ssr.html').toString()
      .replace('<!--head-->', head)
      .replace('<!--app-->', render(data))
      .replace('<!--data-->', `<script>window.__PRODUCT__ = ${escapeJson(data)}</script>`);
    return send(req, res, Buffer.from(html), TYPES['.html']);
  }
  const f = files.get(url.pathname === '/csr' || url.pathname === '/' ? '/csr.html' : url.pathname === '/csr-fast' ? '/csr-fast.html' : url.pathname);
  if (!f) { res.writeHead(404); return res.end('not found'); }
  send(req, res, f, TYPES[extname(url.pathname)] ?? TYPES['.html']);
}).listen(PORT, '127.0.0.1', () => console.log(`lab on http://localhost:${PORT}  (API_MS=${API_MS})`));
