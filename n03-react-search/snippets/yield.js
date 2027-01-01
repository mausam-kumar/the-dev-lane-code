// Plain JavaScript · shown, not measured.
let latest = 0;

async function searchInPieces(q, my) {
  for (let i = 0; i < items.length; i += 500) {
    scorePiece(q, i, i + 500);
    await scheduler.yield(); // Safari: await new Promise(r => setTimeout(r, 0))
    if (my !== latest) return; // a newer key came
  }
  show(results);
}

// Another way: yield when a piece has used its time budget.
async function searchWithBudget(q, my) {
  let start = performance.now();
  for (let i = 0; i < items.length; i++) {
    scoreOne(q, i);
    if (performance.now() - start >= 8) { // 8 ms: a budget to test
      await scheduler.yield();
      if (my !== latest) return;
      start = performance.now();
    }
  }
  show(results);
}
