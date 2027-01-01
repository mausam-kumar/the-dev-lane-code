console.log("script starts");
setTimeout(() => console.log("setTimeout"), 0);
Promise.resolve().then(() => console.log("promise then"));
queueMicrotask(() => console.log("queueMicrotask"));
console.log("script ends");
