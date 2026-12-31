// The lab server for the main-thread video (a shop search box over 20,000 made-up products). node:http only.
// Every response is "Cache-Control: no-store". 127.0.0.1 only.
// Routes: /?v=slow|debounce|yield|worker|virtual  the search page;  /order.html  the task/microtask order demo;  /<file> static files.
// usage: node server.mjs   (PORT=8613 by default; one log line per request)
import {createServer} from 'node:http';
import {readFileSync, readdirSync} from 'node:fs';
import {extname, join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const site = join(dirname(fileURLToPath(import.meta.url)), 'site');
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.jsx': 'text/javascript; charset=utf-8'};
const files = new Map(readdirSync(site).map((n) => ['/' + n, {body: readFileSync(join(site, n)), type: TYPES[extname(n)] ?? 'application/octet-stream'}]));
const PORT = Number(process.env.PORT ?? 8613);
createServer((req, res) => {
  const path = new URL(req.url, 'http://lab').pathname;
  const f = files.get(path === '/' ? '/index.html' : path);
  console.log(`${new Date().toISOString()} ${req.method} ${req.url} ${f ? 200 : 404}`);
  if (!f) { res.writeHead(404, {'Cache-Control': 'no-store'}); return res.end('not found'); }
  res.writeHead(200, {'Content-Type': f.type, 'Content-Length': f.body.length, 'Cache-Control': 'no-store'});
  res.end(f.body);
}).listen(PORT, '127.0.0.1', () => console.log(`lab on http://localhost:${PORT}`));
