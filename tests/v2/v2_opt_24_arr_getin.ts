export {};
// Round 3 (w166): an element read by an integer index whose every use is a number operation (OOp::ArrGetIN) reads the
// number by the elements kind; holes (the prototype chain), out of range, booleans / null / undefined / strings-free
// primitives take the generic or ToNumber path, and a getter on Array.prototype runs from the slow path (through the
// register-preserving trampoline: the loop's double accumulator must survive it)
function sum(xs: number[]): number {
  let s = 0.5;
  for (let i = 0; i < xs.length; i++) s += xs[i];
  return s;
}
function sumPast(xs: number[], extra: number): number {
  let s = 0;
  for (let i = 0; i < xs.length + extra; i++) s += xs[i] * 2;
  return s;
}
console.log("dense", sum([1, 2, 3, 4.25]), sum([]), sum([-0, 1e308, 1e308]));
const holes: number[] = [1, 2, 3, 4];
delete holes[1];
console.log("holes", sum(holes), sumPast([1, 2], 1));
const mixed = [1, true, null, undefined, 2] as unknown as number[];
console.log("mixed", sum(mixed));
Object.defineProperty(Array.prototype, 7, {
  get() {
    return 1000;
  },
  configurable: true,
});
const sparse: number[] = [];
sparse.length = 9;
sparse[0] = 1;
sparse[8] = 2;
console.log("proto getter", sum(sparse));
delete (Array.prototype as unknown as Record<number, unknown>)[7];
let acc = 0.25;
const grow: number[] = [];
for (let i = 0; i < 100; i++) {
  grow.push(i * 0.5);
  acc += grow[i] + sum(grow) * 0;
}
console.log("grow", acc, grow.length);
