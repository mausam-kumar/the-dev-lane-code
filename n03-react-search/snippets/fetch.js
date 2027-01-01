// Snippet for the video (not part of the app).
const url = '/api/products?q=phone';
const showResults = (data) => console.log(data);

// The answer arrives as a task; each then callback runs as a microtask.
fetch(url).then((r) => r.json()).then(showResults);

// The same with await: the code after each await runs as a microtask.
async function load() {
  const r = await fetch(url);
  const data = await r.json();
  showResults(data);
}
