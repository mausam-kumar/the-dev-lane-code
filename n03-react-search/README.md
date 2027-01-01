# React shop search: the test page from the videos

This is the React search page from two videos:
- "JavaScript Event Loop Explained: Why Your React Input Lags"
- "Fix a Laggy React Search: Debounce vs useDeferredValue vs Web Worker"

They are in the Frontend System Design series on The Dev Lane.

The page searches 20,000 made-up products. There are several builds of the same page, so you can record each one in Chrome DevTools and compare.

You need Node 22 or newer. Chrome is needed only for `capture.mjs`.

## Run it

```
npm install
node build.mjs          # makes public/products.json (20,000 made-up products, the same every time)
npx vite build          # builds the page into dist/
node server.mjs         # serves it on http://localhost:8613
```

The page uses React's profiling build. It runs as fast as the normal build, and it adds React's own tracks ("Scheduler ⚛", "Components ⚛") to the Performance panel.

## The builds

| Page | What it does |
|---|---|
| http://localhost:8613/?v=slow | The SearchBox from the video: every key searches all 20,000 names and renders one Row per match (about 13,000 for "p"). |
| http://localhost:8613/?v=top50 | Fix 01: render only the best 50 matches. |
| http://localhost:8613/?v=virtual | Fix 02: a virtual list. It renders only the rows you can see, plus a few more. |
| http://localhost:8613/?v=debounce | Fix 03: search only after a pause in typing (`useDebounced`). |
| http://localhost:8613/?v=deferred | Fix 04: `useDeferredValue` with a memoized result list. |
| http://localhost:8613/?v=worker | Fix 06: the search runs in a Web Worker. React still renders every match. |
| http://localhost:8613/?v=best | Virtual list + Web Worker. |
| http://localhost:8613/?v=thrash | Layout thrashing: each row reads its height, then sets it, in `useLayoutEffect` (first 1,000 results). |
| http://localhost:8613/?v=batched | The fix: read all heights first, then set all heights (first 1,000 results). |
| http://localhost:8613/await.html | The await trap: a frame counter that stops while a loop awaits a resolved promise, and keeps moving when the loop awaits a timer. |

## See it in DevTools

1. Open a page, press F12 (Mac: Cmd+Option+I) and open the Performance panel.
2. In the gear menu, set CPU to "4× slowdown".
3. Click Record, type "phone case" in the search box, then click Stop.
4. Hover a bar in the Interactions track to see input delay, processing duration and presentation delay.

## Measure all builds (optional)

`node capture.mjs` types "phone case" into every build in headless Chrome, with a 4× CPU slowdown, 5 times each. It writes medians to `captures/summary.json` and saves DevTools traces you can open in the Performance panel. Set `CHROME=/path/to/chrome` if Chrome is not in the default Mac location.

## Small code files shown in the videos

`snippets/`:
- `order.js`: the console order puzzle
- `await-trap.js`: the await trap
- `yield.js`: `scheduler.yield` in plain JavaScript (shown, not measured)
- `fetch.js`: then and await with fetch
- `inp-attribution.js`: the web-vitals attribution build
- `ime.jsx`: typing with Japanese and Chinese keyboards

All product data is made up.
