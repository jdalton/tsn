// Bug (in the callback-chain merge on master, same kind as bug4 report 2.1): after xs.filter(f).map(g).reduce(h, init()) is fused into a single loop,
// init() is computed before all callbacks; in JavaScript, reduce's argument is computed only after filter and map have both finished.
// If init() modifies a variable the callbacks read, or adds elements to the source array, the result differs. Now it is not fused when the initial value has side effects.
// Also guard: the order of receiver and arguments on the path where the receiver is a temporary array (returned after use).
const log: string[] = [];
function flush(what: string): void { console.log(what, log.join(">")); log.length = 0; }
function src(tag: string): number[] { log.push(tag); return [1, 2, 3, 4, 5, 6]; }
function num(tag: string, n: number): number { log.push(tag); return n; }
let lim = 2;
function raise(): number { lim = 4; return 0; }
// 1. reduce's initial value has side effects, modifying a variable the callback reads.
const xs = [1, 2, 3, 4, 5, 6];
const r1 = xs.filter((x) => x > lim).reduce((a, x) => a + x, raise());
console.log(r1, lim);
lim = 2;
const r2 = xs.map((x) => x * lim).filter((x) => x > 4).reduce((a, x) => a + x, raise());
console.log(r2, lim);
// 2. The initial value adds elements to the source array.
const ys = [1, 2, 3];
function pushMore(): number { ys.push(100); return 0; }
const r3 = ys.map((y) => y + 1).filter((y) => y > 0).reduce((a, y) => a + y, pushMore());
console.log(r3, ys.length);
// 3. The order of the source and the initial value.
const r4 = src("a").filter((x) => x % 2 === 0).map((x) => x * 10).reduce((a, x) => a + x, num("b", 1));
flush("r4 " + r4);
// 4. The path where a temporary array is returned after use.
const r5 = src("a").map((x) => x + 1).reduce((a, x) => a + x, num("b", 0));
flush("r5 " + r5);
const seen: number[] = [];
src("a").filter((x) => x > 3).forEach((x) => { seen.push(x); });
flush("r6 " + seen.join(","));
function cb(tag: string): (x: number) => number { log.push(tag); return (x) => x * 2; }
const r7 = src("a").map(cb("b")).map(cb("c")).length;
flush("r7 " + r7);
const r8 = src("a").filter((x) => x > 1).some((x) => x > num("b", 3));
flush("r8 " + r8);
const r9 = src("a").map((x) => x * 2).filter((x) => x > 4).length + num("b", 1);
flush("r9 " + r9);
