export {};
// Round 5 (w173): Math's functions and constants are numbers while Math is intact (predict_natives.rs).
let acc = 0;
for (let i = 1; i < 200; i++) acc += Math.sqrt(i) * Math.PI + Math.max(i, 3, "7" as unknown as number) - Math.floor(i / 3);
console.log(acc.toFixed(6), Math.hypot(3, 4), Math.sign(-2), Math.round(2.5), Math.min());
// an object argument: valueOf runs (not modeled: the generic path, same output as Node)
const o = { valueOf() { console.log("valueOf"); return 9; } };
console.log(Math.sqrt(o as unknown as number));
