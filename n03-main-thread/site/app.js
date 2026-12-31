// Shop search: one search box over 20,000 products, in six builds (?v=…).
// Each build changes one thing, so we can compare them fairly.
//   slow      every key press: search all 20,000 names, then draw every match
//   debounce  the same work, but only after 300 ms with no key press
//   yield     the same work in small pieces, with a pause between pieces
//   worker    the search runs in a Web Worker; the main thread still draws every match
//   virtual   only the ~25 rows you can see are drawn
//   best      worker + virtual
//   noread    like slow, but without the size read, so layout happens in the frame (not inside the handler)
//   top50     like slow, but draw only the best 50 matches, with a 'see all' line
import {search, rowHtml, score, clean} from './search.js';
import {lab} from './measure.js';

const V = new URLSearchParams(location.search).get('v') || 'slow';
lab.v = V;
document.getElementById('ver').textContent = `build: ${V}`;
const $q = document.getElementById('q');
const $list = document.getElementById('list');
const $box = document.getElementById('box');
const $count = document.getElementById('count');
const items = await (await fetch('products.json')).json();

const showCount = (n) => {
  $count.textContent = n ? `${n.toLocaleString('en-IN')} results` : '';
};

// Draw every result: build the HTML, put the rows in the page, then lay them out.
function drawAll(results, searchMs = 0, total = results.length) {
  const a = performance.now();
  const html = results.map(rowHtml).join('');
  const b = performance.now();
  $list.style.height = '';
  $list.innerHTML = html;
  const c = performance.now();
  if (V !== 'noread') void $list.offsetHeight; // reading a size forces layout now, so we can time it
  const d = performance.now();
  lab.parts.push({n: results.length, search: searchMs, buildHtml: b - a, insert: c - b, layout: d - c});
  showCount(total);
}

function timedSearch() {
  const a = performance.now();
  const results = search(items, $q.value);
  return [results, performance.now() - a];
}

// Fix 02 · virtual list: a tall empty list; only the rows in view are real elements.
const ROW = 38;
let vres = [];
function drawVisible() {
  const first = Math.max(0, Math.floor($box.scrollTop / ROW) - 5);
  const last = Math.min(vres.length, first + Math.ceil(520 / ROW) + 10);
  $list.style.height = vres.length * ROW + 'px';
  $list.innerHTML = vres
    .slice(first, last)
    .map((r, i) => rowHtml(r).replace('<li>', `<li style="position:absolute;left:0;right:0;top:${(first + i) * ROW}px">`))
    .join('');
}
function drawVirtual(results) {
  vres = results;
  $box.scrollTop = 0;
  drawVisible();
  showCount(results.length);
}
$box.addEventListener('scroll', () => {
  if (V === 'virtual' || V === 'best') drawVisible();
});

function finish() {
  lab.done++;
  lab.finishT.push(performance.now());
  lab.counts.push($count.textContent);
}

let seq = 0;
const run = {};

// The slow build: search and draw everything on every key press.
run.slow = () => {
  lab.searches++;
  drawAll(...timedSearch());
  finish();
};

run.noread = run.slow;

// Fix 01 · top 50: sort by best match (search already does), draw only the first 50.
run.top50 = () => {
  lab.searches++;
  const [results, ms] = timedSearch();
  drawAll(results.slice(0, 50), ms, results.length);
  if (results.length > 50) $list.insertAdjacentHTML('beforeend', `<li class="all">see all ${results.length.toLocaleString('en-IN')} results</li>`);
  finish();
};

run.virtual = () => {
  lab.searches++;
  const [results, ms] = timedSearch();
  lab.parts.push({n: results.length, search: ms});
  drawVirtual(results);
  finish();
};

// Fix 03 · debounce: search once, 300 ms after the last key press.
let timer;
run.debounce = () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    lab.searches++;
    drawAll(search(items, $q.value));
    finish();
  }, 300);
};

// Fix 04 · yield (split the work): 500 products, then a pause, so the browser can handle keys and draw.
const pause = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise((r) => setTimeout(r, 0)));
run.yield = async () => {
  const my = ++seq;
  lab.searches++;
  const q = clean($q.value.trim());
  const out = [];
  if (q) {
    for (let i = 0; i < items.length; i += 500) {
      for (const it of items.slice(i, i + 500)) {
        const r = score(it.name, q);
        if (r) out.push({id: it.id, name: it.name, price: it.price, s: r.s, hits: r.hits});
      }
      await pause();
      if (my !== seq) return; // a newer key press won: stop this old search
    }
  }
  out.sort((a, b) => b.s - a.s || a.id - b.id);
  $list.innerHTML = '';
  $list.style.height = '';
  for (let i = 0; i < out.length; i += 300) {
    $list.insertAdjacentHTML('beforeend', out.slice(i, i + 300).map(rowHtml).join(''));
    await pause();
    if (my !== seq) return;
  }
  showCount(out.length);
  finish();
};

// Fix 06 · Web Worker: the search runs on another thread; the results come back in a message.
let worker;
if (V === 'worker' || V === 'best') {
  worker = new Worker('worker.js', {type: 'module'});
  worker.postMessage({items});
  worker.onmessage = (e) => {
    if (e.data.seq !== seq) return;
    lab.workerMs = (lab.workerMs || []).concat(e.data.ms);
    (V === 'best' ? drawVirtual : drawAll)(e.data.res);
    finish();
  };
}
run.worker = run.best = () => {
  lab.searches++;
  worker.postMessage({q: $q.value, seq: ++seq});
};

$q.addEventListener('input', (e) => {
  lab.inputT.push(e.timeStamp);
  run[V]();
});
lab.ready = true;
