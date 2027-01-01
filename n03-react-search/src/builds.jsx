// The fixes, one component each.
// Each changes one thing from SearchBox.jsx (the slow version).
import {
  useState, useEffect, useRef, useDeferredValue, useLayoutEffect, useMemo, memo,
} from 'react';
import {search} from './search.js';
import {Row} from './Row.jsx';
import {Count, SearchBox} from './SearchBox.jsx';

const Box = ({query, setQuery, n, children, ...ul}) => (
  <main>
    <input
      value={query}
      onChange={(e) => setQuery(e.target.value)}
      placeholder="Search 20,000 products"
    />
    <Count n={n} />
    <ul {...ul}>{children}</ul>
  </main>
);

// Fix 01 · top 50: the results are already sorted best first.
// Show only the first 50.
function Top50({products}) {
  const [query, setQuery] = useState('');
  const results = search(products, query);
  return (
    <Box query={query} setQuery={setQuery} n={results.length}>
      {results.slice(0, 50).map((item) => <Row key={item.id} item={item} />)}
      {results.length > 50 && (
        <li className="all">see all {results.length.toLocaleString('en-IN')} results</li>
      )}
    </Box>
  );
}

// Fix 02 · virtual list: one tall empty list.
// Only the rows you can see (plus a few) are real elements.
const ROW = 38, VIEW = 520;
function VirtualList({results}) {
  const [top, setTop] = useState(0);
  const first = Math.max(0, Math.floor(top / ROW) - 5);
  const last = Math.min(results.length, first + Math.ceil(VIEW / ROW) + 10);
  return (
    <ul onScroll={(e) => setTop(e.currentTarget.scrollTop)}>
      <li className="spacer" style={{height: results.length * ROW}} />
      {results.slice(first, last).map((item, i) => (
        <Row
          key={item.id}
          item={item}
          style={{position: 'absolute', left: 0, right: 0, top: (first + i) * ROW}}
        />
      ))}
    </ul>
  );
}
function Virtual({products}) {
  const [query, setQuery] = useState('');
  const results = search(products, query);
  return (
    <main>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search 20,000 products"
      />
      <Count n={results.length} />
      <VirtualList key={query} results={results} />
    </main>
  );
}

// Fix 03 · debounce: search once, 300 ms after the last key press.
function useDebounced(value, ms) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
function Debounce({products}) {
  const [query, setQuery] = useState('');
  const q = useDebounced(query, 300);
  // runs only when q changes
  const results = useMemo(() => search(products, q), [products, q]);
  return (
    <main>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search 20,000 products"
      />
      <Count n={results.length} />
      <ul>{results.map((item) => <Row key={item.id} item={item} />)}</ul>
    </main>
  );
}

// Fix 04 · useDeferredValue (React's own way to yield).
// The letter shows at once; React renders the list later,
// and stops that render if a newer key comes.
function Deferred({products}) {
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query);
  return (
    <main>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search 20,000 products"
      />
      <Results products={products} query={q} />
    </main>
  );
}
const Results = memo(function Results({products, query}) {
  const results = search(products, query);
  return (
    <>
      <Count n={results.length} />
      <ul>{results.map((item) => <Row key={item.id} item={item} />)}</ul>
    </>
  );
});

// Fix 06 · Web Worker: the search runs on another thread.
// The results come back in a message. Each search has a number,
// so an old answer that arrives late is ignored.
function useWorkerSearch(products, query) {
  const [results, setResults] = useState([]);
  const w = useRef(null), seq = useRef(0);
  useEffect(() => {
    const worker = new Worker(new URL('./worker.js', import.meta.url), {type: 'module'});
    worker.postMessage({items: products});
    worker.onmessage = (e) => {
      if (e.data.seq === seq.current) setResults(e.data.res);
    };
    w.current = worker;
    return () => worker.terminate();
  }, [products]);
  useEffect(() => {
    w.current.postMessage({q: query, seq: ++seq.current});
  }, [query]);
  return results;
}
function Worker_({products}) {
  const [query, setQuery] = useState('');
  const results = useWorkerSearch(products, query);
  return (
    <Box query={query} setQuery={setQuery} n={results.length}>
      {results.map((item) => <Row key={item.id} item={item} />)}
    </Box>
  );
}
function Best({products}) {
  const [query, setQuery] = useState('');
  const results = useWorkerSearch(products, query);
  return (
    <main>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search 20,000 products"
      />
      <Count n={results.length} />
      <VirtualList key={results.length + query} results={results} />
    </main>
  );
}

// Forced layout (video A). Each row makes its height fit its name:
// it reads the name's height, then sets its own.
// Thrash: every row reads a size right after the row before it
// changed the page, so every read forces a new layout.
const SHOW = 1000; // these two pages show the first 1,000 results
function MeasuredRow({item}) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const li = ref.current;
    const h = li.firstChild.offsetHeight;  // read: forces layout
    li.style.height = h + 4 + 'px';        // write: makes that layout old again
  });
  return (
    <li ref={ref}>
      <span className="n">{item.name}</span>
      <span className="p">₹{item.price}</span>
    </li>
  );
}
function Thrash({products}) {
  const [query, setQuery] = useState('');
  const results = search(products, query);
  return (
    <Box query={query} setQuery={setQuery} n={results.length}>
      {results.slice(0, SHOW).map((item) => <MeasuredRow key={item.id} item={item} />)}
    </Box>
  );
}
// Batched: one effect reads every height first, then sets every height.
// One layout for all the rows.
function Batched({products}) {
  const [query, setQuery] = useState('');
  const results = search(products, query);
  const ul = useRef(null);
  useLayoutEffect(() => {
    const rows = [...ul.current.children];
    // all reads
    const heights = rows.map((li) => li.firstChild.offsetHeight);
    // then all writes
    rows.forEach((li, i) => (li.style.height = heights[i] + 4 + 'px'));
  }, [results]);
  return (
    <main>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search 20,000 products"
      />
      <Count n={results.length} />
      <ul ref={ul}>
        {results.slice(0, SHOW).map((item) => (
          <li key={item.id}>
            <span className="n">{item.name}</span>
            <span className="p">₹{item.price}</span>
          </li>
        ))}
      </ul>
    </main>
  );
}

export const BUILDS = {
  slow: SearchBox, top50: Top50, virtual: Virtual, debounce: Debounce, deferred: Deferred,
  worker: Worker_, best: Best, thrash: Thrash, batched: Batched,
};
