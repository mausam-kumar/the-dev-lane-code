// Fix 04 · yield: what we measured (500 products per piece, rows 300 at a time)
async function yieldToMain() {
  if (globalThis.scheduler?.yield) return scheduler.yield();
  return new Promise((r) => setTimeout(r, 0));
}

async function search(q) {
  const my = ++latest;
  for (let i = 0; i < items.length; i += 500) {
    checkNames(items.slice(i, i + 500), q);
    await yieldToMain();
    if (my !== latest) return;
  }
  for (let i = 0; i < rows.length; i += 300) {
    addRows(rows.slice(i, i + 300));
    await yieldToMain();
    if (my !== latest) return;
  }
}

// Another way to test: yield by a time budget
let start = performance.now();
// … inside the loop:
//   if (performance.now() - start >= 8) {
//     await yieldToMain();
//     start = performance.now();
//   }
