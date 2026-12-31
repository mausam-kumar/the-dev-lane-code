// main thread
let seq = 0;
function search(q) {
  worker.postMessage({ q, seq: ++seq });
}
worker.onmessage = ({ data }) => {
  if (data.seq !== seq) return;
  drawRows(data.res);
};

// worker.js
self.onmessage = ({ data }) => {
  const res = searchProducts(data.q);
  self.postMessage({ seq: data.seq, res });
};
