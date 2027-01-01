# CSR vs SSR: the React test page from the video

The test page from the video "CSR vs SSR" (The Dev Lane, Frontend System Design series).
It is one small React shop page with one made-up product, built two ways:

- `/csr` (client-side rendering): the HTML has an empty `<div id="root">`. The browser downloads the JavaScript, React asks `/api/product` for the data, and then it builds the page.
- `/ssr` (server-side rendering): the server gets the data, renders the same `App` to HTML with `renderToString`, and sends the finished page plus the data as JSON. In the browser, `hydrateRoot` attaches the click handlers.

The "database" waits 300 ms. `src/rest-of-app.js` is made-up code that stands in for the rest of a real app, so the page ships about as much JavaScript as a typical mobile page (about 540 KB compressed). It is generated when you build.

You need Node 22 or newer. To measure, you also need Google Chrome.

## Run it

```
npm install
npm run build      # makes src/rest-of-app.js, then the CSR, SSR and small builds
npm start          # http://localhost:8614/csr and http://localhost:8614/ssr
```

Other pages:

| URL | What it shows |
|---|---|
| `/csr-fast` | CSR, but the HTML starts the data request and the photo download right away |
| `/ssr?v=disabled` | "Add to cart" is disabled until React has hydrated it |
| `/ssr?v=form` | "Add to cart" is a real HTML form, so it works before hydration |
| `/ssr?v=mismatch` | the page renders the time in the browser too: React error 418 (hydration mismatch) |
| `/ssr?v=mismatch-fixed` | the server makes the time once and sends it with the data |

Settings (environment variables): `API_MS=1500 npm start` makes the database slow. `DIST=dist-light npm start` uses the small build (React and the page only, about 71 KB).

## Try it like in the video

1. Open DevTools. In Performance, open the capture settings: CPU "4× slowdown", Network "Lighthouse mobile" (or a custom profile: 150 ms latency, 1.6 Mbit/s down, 750 kbit/s up).
2. Open `/csr`, then `/ssr`. Watch when the shoes appear. Record both in the Performance panel and find FCP and LCP in the Timings track.
3. Right-click each page → View page source. Compare the `root` div.
4. On `/ssr`, click "Add to cart" right away. Nothing happens until the JavaScript has downloaded and hydration has run. Then try `/ssr?v=form`.
5. Run `curl -s localhost:8614/csr | grep -i title` and the same for `/ssr`: this is roughly what a link-preview bot sees.

## Measure

```
npm run capture    # headless Chrome, CPU 4×, the network above, median of 5 runs → captures/summary.json
```

Your numbers will differ from the video: they depend on your computer and Chrome version. Compare the two pages, not the exact milliseconds.

All product data, names and reviews are made up.
