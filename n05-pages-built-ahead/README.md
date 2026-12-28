# Pages Built Ahead of Time: the test server from the video

This is the small shop server used in the video "Pages Built Ahead of Time" (The Dev Lane, Frontend System Design series).
It serves the same made-up product page in three ways:

| Page | How it is built |
|---|---|
| http://localhost:8625/ssr | Server-side rendering: read the data (300 ms) and build the page on every visit. |
| http://localhost:8625/ssg | Static site generation: built once when the server starts, then the saved copy is sent. |
| http://localhost:8625/isr | Incremental static regeneration: a saved copy, rebuilt in the background when it is older than 10 seconds. |

Each page shows the price, when the page was built, and how long the server took to answer.

You need Node 22 or newer. Nothing to install.

## Run it

```
node server.mjs                     # or: REVALIDATE_S=30 node server.mjs
```

## Try it like in the video

1. Open /ssr and reload it a few times. The build time changes every time.
2. Open /ssg and reload it. The build time stays the same.
3. Change the price: `curl -X POST "http://localhost:8625/price?value=2999"`
4. Reload /ssr (new price) and /ssg (old price: stale).
5. Wait more than 10 seconds, then open /isr twice. The first visit gets the old copy; the second gets the new one.

All data here is made up.
