// Round 3 (w166): forEach / push / map on a non-escaping array (ArrIter / ArrPush when nothing patches Array.prototype)
// follow a program that replaces the Array.prototype methods: the replacements are called, then the originals again
export {};
function run(tag: string) {
  const xs = [1, 2, 3];
  let s = 0;
  xs.forEach((x) => { s += x; });
  const n = xs.push(4);
  const m = xs.map((x) => x * 2);
  console.log(tag, s, n, m.length);
}
run("before");
const origF = Array.prototype.forEach;
const origP = Array.prototype.push;
const origM = Array.prototype.map;
(Array.prototype as any).forEach = function () { console.log("patched forEach"); };
(Array.prototype as any).push = function () { console.log("patched push"); return -1; };
(Array.prototype as any).map = function () { console.log("patched map"); return []; };
run("after");
Array.prototype.forEach = origF; Array.prototype.push = origP; Array.prototype.map = origM;
run("restored");
