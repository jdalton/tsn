// setInterval / clearInterval: called repeatedly by interval; clearing itself inside the callback; clearTimeout can also clear an interval (the two are interchangeable in Node);
// and the ordering when interleaved with setTimeout.
const log: string[] = [];
let n = 0;
const a = setInterval(() => {
  n++;
  log.push("a" + n);
  if (n === 3) clearInterval(a);
}, 10);
let m = 0;
const b = setInterval(() => {
  m++;
  log.push("b" + m);
}, 25);
setTimeout(() => {
  log.push("t");
  clearTimeout(b);
}, 60);
setTimeout(() => {
  console.log(log.join(" "));
  // Creating another one inside the callback; stop after running twice
  let k = 0;
  const c = setInterval(() => {
    k++;
    console.log("c", k);
    if (k === 2) clearInterval(c);
  }, 5);
}, 100);
clearInterval(undefined);
