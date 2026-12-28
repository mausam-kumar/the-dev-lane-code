# The Main Thread and Long Tasks: the test page from the video

This is the small shop search page used in the video "The Main Thread and Long Tasks" (The Dev Lane, Frontend System Design series).
It searches 20,000 made-up products. There are six builds of the same page, so you can see each fix for yourself.

You need Node 22 or newer and Google Chrome. Nothing to install.

## Run it

```
node build.mjs     # makes site/products.json (20,000 made-up products, the same every time)
node server.mjs    # serves the page on http://localhost:8613
```

Then open one of these pages:

| Page | What it does |
|---|---|
| http://localhost:8613/?v=slow | After every key: search all 20,000 names, then draw every match. All on the main thread. |
| http://localhost:8613/?v=debounce | The same, but only after a 300 ms pause in typing. |
| http://localhost:8613/?v=yield | Split the work: search and draw in pieces, with `await scheduler.yield()` between pieces. A newer key stops the old search. |
| http://localhost:8613/?v=worker | The search runs in a Web Worker. The main thread still draws every match. |
| http://localhost:8613/?v=virtual | Search on the main thread, but draw only the ~25 rows you can see. |
| http://localhost:8613/?v=best | Worker + virtual list. |
| http://localhost:8613/order.html | Which runs first: a task, a microtask, or requestAnimationFrame? |

## Try it like in the video

1. Open DevTools → Performance. Set CPU to "4× slowdown".
2. Click record, type "phone case" in the search box, then stop.
3. Look for the wide blocks with red stripes on the Main track. Those are long tasks (over 50 ms).
4. Try each build and compare.

## Measure all builds

```
node capture.mjs
```

This starts its own Chrome (headless), types "phone case" one key every 120 ms with 4× CPU slowdown, five times for each build.
It writes the results to ./captures (summary.json, plus two traces you can open in the DevTools Performance panel).
On Windows or Linux, set CHROME to your Chrome path first. Your numbers will not match the video exactly: they depend on your computer.

Note: Chrome cannot slow down the CPU for a worker, so in the worker builds the search runs at full speed.
