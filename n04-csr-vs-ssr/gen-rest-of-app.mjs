// Writes src/rest-of-app.js: made-up code that stands in for the rest of a real app (router, state, analytics, UI kit).
// With it, the page ships about the median mobile JavaScript size (558 KB compressed, Web Almanac 2024).
// Seeded, so every build is the same. The browser must download, parse and run it before React starts.
import {writeFileSync} from 'node:fs';
let s = 5; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // mulberry32
const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const str = (n) => Array.from({length: n}, () => chars[Math.floor(rnd() * chars.length)]).join('');
const N = Number(process.env.N ?? 3550);
let out = '// made-up stand-in for the rest of a real app (see gen-rest-of-app.mjs)\nconst parts = [];\n';
for (let i = 0; i < N; i++) out += `parts.push(function part${i}(x) { const k = "${str(170)}"; let h = ${i}; for (let j = 0; j < k.length; j += 7) h = (h * 31 + k.charCodeAt(j) + x) | 0; return h; });\n`;
out += 'let seed = 0;\nfor (const p of parts) seed = p(seed);\nexport const appReady = seed;\n';
writeFileSync(new URL('./src/rest-of-app.js', import.meta.url), out);
console.log('rest-of-app parts', N, 'bytes', out.length);
