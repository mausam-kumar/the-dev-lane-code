// Snippet for the video. The page public/await.html runs this same code.
// doPiece() does a small piece of work (about 10 ms); 300 pieces ≈ 3 seconds.

// Looks like it gives the browser a break after every piece. It does not.
async function work() {
  for (let i = 0; i < 300; i++) {
    doPiece();
    await Promise.resolve();
  }
}

// One line changed: wait for a timer, which is a new task.
async function workFixed() {
  for (let i = 0; i < 300; i++) {
    doPiece();
    await new Promise((r) => setTimeout(r, 0));
  }
}
