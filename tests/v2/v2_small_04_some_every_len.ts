export {};
// some / every read the array's length once, before the callback runs (ECMA-262 23.1.3.29 / 23.1.3.6: LengthOfArrayLike
// is read before the loop; every index below it is tested with HasProperty). A callback that grows or shrinks the array
// must not change the visit set.
const grow: number[] = [1, 2];
const seenGrow: number[] = [];
const someGrow = grow.some((v, k) => { seenGrow.push(k); grow.push(v * 10); return false; });
console.log("some grow", someGrow, seenGrow.join(","), grow.length);
const grow2: number[] = [1, 2];
const seenEvery: number[] = [];
const everyGrow = grow2.every((v, k) => { seenEvery.push(k); grow2.push(v); return true; });
console.log("every grow", everyGrow, seenEvery.join(","), grow2.length);
const shrink: number[] = [1, 2, 3, 4];
const seenShrink: number[] = [];
const someShrink = shrink.some((v, k) => { seenShrink.push(k); shrink.length = 1; return false; });
console.log("some shrink", someShrink, seenShrink.join(","));
const shrink2: number[] = [1, 2, 3, 4];
const seenShrink2: number[] = [];
const everyShrink = shrink2.every((v, k) => { seenShrink2.push(k); shrink2.length = 1; return true; });
console.log("every shrink", everyShrink, seenShrink2.join(","));
// the callback may also push while the last element is tested
const mixed: number[] = [1];
console.log("mixed", mixed.some((v, k) => { mixed.push(2); return k === 0 && v === 1; }), mixed.length);
