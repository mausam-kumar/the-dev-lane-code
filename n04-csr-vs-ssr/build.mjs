// Writes site/big.js: about 400 KB of real code that the browser must download, read and run, like the framework and
// other code of a real app. It builds tables of numbers when it runs (no network, nothing on screen).
import {writeFileSync} from 'node:fs';
let s = 'const T = [];\n';
for (let i = 0; i < 2600; i++) s += `T.push(function f${i}(x) { let a = ${i}; for (let k = 0; k < 40; k++) a = (a * 31 + x + k) % 1000003; return a; });\n`;
s += 'let sum = 0; for (let r = 0; r < 60; r++) for (const f of T) sum += f(r);\nexport default sum;\n';
writeFileSync(new URL('./site/big.js', import.meta.url), s);
console.log('big.js', (s.length / 1024).toFixed(0), 'KB');
