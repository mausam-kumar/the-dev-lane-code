// The search work, shared by the page and the worker.
// A "fuzzy" match: the letters of the query must appear in order in the name;
// matches that start words or sit together score higher.
// Names are cleaned (lower case, accents removed) on every search,
// as many real apps do. 20,000 names per keystroke.
export function clean(t) {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
export function score(name, q) {
  const n = clean(name); let i = 0, s = 0, prev = -2; const hits = [];
  for (let k = 0; k < q.length; k++) {
    const c = q[k]; if (c === ' ') continue;
    while (i < n.length && n[i] !== c) i++;
    if (i >= n.length) return null;
    s += (i === prev + 1 ? 3 : 1) + (i === 0 || n[i - 1] === ' ' ? 2 : 0);
    hits.push(i); prev = i; i++;
  }
  return {s, hits};
}
export function search(items, query) {
  const q = clean(query.trim()); if (!q) return [];
  const t0 = performance.now();
  const out = [];
  for (const it of items) {
    const r = score(it.name, q);
    if (r) out.push({id: it.id, name: it.name, price: it.price, s: r.s, hits: r.hits});
  }
  out.sort((a, b) => b.s - a.s || a.id - b.id);
  // shows as "search" on its own "Shop search" track in the DevTools Performance panel
  performance.measure('search', {
    start: t0,
    detail: {
      devtools: {track: 'Shop search', color: 'tertiary', tooltipText: `${out.length} matches`},
    },
  });
  globalThis.__lab && globalThis.__lab.searches++;
  return out;
}
