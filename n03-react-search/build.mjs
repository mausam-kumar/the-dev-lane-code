// Writes public/products.json: 20,000 made-up product names from fixed word lists (seeded, so every build is the same).
import {writeFileSync} from 'node:fs';
let s = 7; const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const brand = ['Nova', 'Zenith', 'Orbit', 'Lumen', 'Pixel', 'Aero', 'Vertex', 'Kite', 'Mango', 'Indigo', 'Sora', 'Tula', 'Bolt', 'Fern', 'Quartz', 'Rio'];
const adj = ['slim', 'rugged', 'clear', 'leather', 'matte', 'wireless', 'magnetic', 'foldable', 'mini', 'pro', 'eco', 'soft', 'smart', 'classic'];
const thing = ['phone case', 'phone stand', 'charger', 'cable', 'earbuds', 'headphones', 'power bank', 'screen guard', 'laptop sleeve', 'backpack', 'water bottle', 'desk lamp', 'keyboard', 'mouse', 'speaker', 'watch strap', 'notebook', 'pen set', 'tripod', 'camera bag'];
const colour = ['black', 'white', 'blue', 'red', 'green', 'grey', 'pink', 'yellow', 'navy', 'olive'];
const out = []; for (let i = 0; i < 20000; i++) out.push({id: i + 1, name: `${pick(brand)} ${pick(adj)} ${pick(thing)}, ${pick(colour)}`, price: 199 + Math.floor(rnd() * 4800)});
writeFileSync(new URL('./public/products.json', import.meta.url), JSON.stringify(out));
console.log('products', out.length);
