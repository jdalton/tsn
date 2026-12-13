export {};
// performance.now / timeOrigin (only their shape: the values vary), WeakRef
const t0 = performance.now();
let x = 0;
for (let i = 0; i < 1000; i++) x += i;
const t1 = performance.now();
console.log(typeof t0, t1 >= t0, t0 >= 0, t0 < 60000, typeof performance.timeOrigin, performance.timeOrigin > 1.6e12, x);
const target = { id: 7, tags: ["a"] };
const ref = new WeakRef(target);
console.log(ref.deref() === target, ref.deref()?.id, ref, [ref]);
