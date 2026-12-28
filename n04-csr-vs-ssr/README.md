# CSR vs SSR: the test pages from the video

These are the two shop pages used in the video "CSR vs SSR" (The Dev Lane, Frontend System Design series).
Both show the same made-up product, with the same JavaScript (about 300 KB).

- `/csr` sends an almost empty HTML. The browser runs the JavaScript, asks for the data, and builds the page.
- `/ssr` sends the full HTML, built on the server. The same JavaScript then makes the button work.

The server waits 300 ms for the data, like a real database.

You need Node 22 or newer and Google Chrome. Nothing to install.

## Run it

```
node build.mjs     # makes site/big.js (the 300 KB of JavaScript)
node server.mjs    # serves http://localhost:8614/csr and http://localhost:8614/ssr
```

## Try it like in the video

1. Open DevTools → Network. Set the network to "Slow 4G". In Performance, set CPU to "4× slowdown".
2. Open /csr, then /ssr. Watch when the shoes appear.
3. Right-click each page → View page source. Look at the main part.
4. On /ssr, tap "Add to cart" right away. Nothing happens until the JavaScript is ready.

## Measure both pages

```
node capture.mjs
```

This starts its own Chrome (headless), opens each page five times on a slow phone (CPU 4× slower, slow network),
and writes the times to captures/summary.json.

All data here is made up.
