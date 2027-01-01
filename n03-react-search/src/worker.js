import {search} from './search.js';
let items = [];
onmessage = (e) => {
  if (e.data.items) { items = e.data.items; return; }
  const res = search(items, e.data.q);
  postMessage({seq: e.data.seq, res});
};
