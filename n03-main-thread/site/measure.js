// Lab measurements only (not part of the search box): the browser's own timers for every key press,
// long animation frames and long tasks. capture.mjs reads window.__lab after typing.
export const lab = (window.__lab = {searches: 0, done: 0, events: [], loaf: [], long: [], parts: [], inputT: [], finishT: [], counts: [], ready: false});

const watch = (type, map, opts = {}) => {
  try {
    new PerformanceObserver((list) => lab[map.key].push(...list.getEntries().map(map.fn))).observe({type, buffered: true, ...opts});
  } catch {}
};
watch('event', {key: 'events', fn: (e) => ({name: e.name, start: e.startTime, dur: e.duration, delay: e.processingStart - e.startTime, proc: e.processingEnd - e.processingStart})}, {durationThreshold: 16});
watch('long-animation-frame', {key: 'loaf', fn: (e) => ({start: e.startTime, dur: e.duration, block: e.blockingDuration,
  render: e.renderStart ? e.startTime + e.duration - e.renderStart : 0, style: e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0})});
watch('longtask', {key: 'long', fn: (e) => ({start: e.startTime, dur: e.duration})});
