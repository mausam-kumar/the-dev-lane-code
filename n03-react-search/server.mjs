// Serves the built page (dist/, made by `npx vite build`) on http://localhost:8613. node:http only, 127.0.0.1 only.
// Pages: /?v=slow|top50|virtual|debounce|deferred|worker|best|thrash|batched
import {createServer} from 'node:http';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {extname, join, dirname, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), 'dist');
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json'};
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const files = new Map(walk(root).map((p) => ['/' + relative(root, p), {body: readFileSync(p), type: TYPES[extname(p)] ?? 'application/octet-stream'}]));
const PORT = Number(process.env.PORT ?? 8613);
createServer((req, res) => {
  const path = new URL(req.url, 'http://lab').pathname;
  const f = files.get(path === '/' ? '/index.html' : path);
  if (!f) { res.writeHead(404, {'Cache-Control': 'no-store'}); return res.end('not found'); }
  res.writeHead(200, {'Content-Type': f.type, 'Content-Length': f.body.length, 'Cache-Control': 'no-store'});
  res.end(f.body);
}).listen(PORT, '127.0.0.1', () => console.log(`lab on http://localhost:${PORT}`));
