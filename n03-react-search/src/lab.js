// Lab measurements only (not part of the search box). capture.mjs reads window.__lab after typing.
// inputT: when each key's input event ran; finishT: when the new results were in the page; plus the browser's
// own records: Event Timing (INP parts), long animation frames and long tasks.
export const lab = (window.__lab = {searches: 0, done: 0, events: [], loaf: [], long: [], parts: [], inputT: [], finishT: [], counts: [], ready: false});
const watch = (type, key, fn, opts = {}) => {
  try { new PerformanceObserver((l) => lab[key].push(...l.getEntries().map(fn))).observe({type, buffered: true, ...opts}); } catch {}
};
watch('event', 'events', (e) => ({name: e.name, start: e.startTime, dur: e.duration, delay: e.processingStart - e.startTime, proc: e.processingEnd - e.processingStart}), {durationThreshold: 16});
watch('long-animation-frame', 'loaf', (e) => ({start: e.startTime, dur: e.duration, block: e.blockingDuration,
  render: e.renderStart ? e.startTime + e.duration - e.renderStart : 0, style: e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0}));
watch('longtask', 'long', (e) => ({start: e.startTime, dur: e.duration}));
addEventListener('input', (e) => lab.inputT.push(e.timeStamp), true);
// results are "in the page" after React's commit (the Profiler in main.jsx calls this)
export function committed() {
  if (!lab.ready) return;
  lab.done++; lab.finishT.push(performance.now()); lab.counts.push(document.getElementById('count')?.textContent ?? '');
}
