import {search} from './search.js';
let items = [];
onmessage = (e) => {
  if (e.data.items) { items = e.data.items; return; }
  const t0 = performance.now();
  const res = search(items, e.data.q);
  postMessage({q: e.data.q, seq: e.data.seq, res, ms: performance.now() - t0});
};
