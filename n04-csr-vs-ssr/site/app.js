// The page's JavaScript. In both versions it makes the "Add to cart" button work.
// In client-side rendering (?csr), it must first ask the server for the data and build the HTML.
import {productHtml} from './render.js';
import './big.js'; // stands in for the rest of a real app (a framework and other code): about 400 KB to download and run

const app = document.getElementById('app');
if (app.dataset.mode === 'csr') {
  const res = await fetch('/api/product');
  const p = await res.json();
  app.innerHTML = productHtml(p);
}
document.getElementById('buy').addEventListener('click', () => { document.getElementById('cart').textContent = 'Added to cart ✓'; });
window.__lab = {ready: performance.now()};
