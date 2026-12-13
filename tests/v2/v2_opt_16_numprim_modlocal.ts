export {};
// Round 3 (w166): (1) `+` / `<` on non-string primitives (number | undefined | null | boolean) is numeric on ToNumber;
// (2) module variables only the module init touches live in C locals of the init; (3) number-key element writes do not
// block the inline `push` (an own `push` through a string key still does).

// (1) number | undefined sums: out-of-range reads give undefined → NaN
const xs: number[] = [];
for (let i = 0; i < 10; i++) xs.push(i * 3);
let s = 0;
for (let i = 0; i < xs.length; i++) s += xs[i];
console.log("sum", s);
let t = 0;
for (let i = 0; i <= xs.length; i++) t += xs[i];   // the last read is undefined
console.log("sum+undef", t);
const mixed: (number | boolean | null | undefined)[] = [1, true, null, undefined, 2.5, false];
let m = 0;
let lt = 0;
for (let i = 0; i < mixed.length; i++) {
  const v = mixed[i];
  m = m + (v as number);
  if ((v as number) < 2) lt++;
  if ((v as number) >= 1) lt += 10;
}
console.log("mixed", m, lt);
const opt: (number | undefined)[] = [1, undefined, 3];
console.log("cmp", (opt[1] as number) < 1, (opt[1] as number) > 1, (opt[0] as number) <= 1, (opt[5] as number) >= 0);

// (2) module variables: read before any store (undefined), loops, one touched by a function too
let early: number | undefined;
console.log("early", early);
early = 5;
let acc = 0;
for (let i = 0; i < 1000; i++) acc += i % 7;
console.log("acc", acc);
let shared = 1;
function bump(): number { shared *= 2; return shared; }
for (let i = 0; i < 5; i++) bump();
console.log("shared", shared, early);
let flag = false;
let str = "a";
for (let i = 0; i < 3; i++) { flag = !flag; str += i; }
console.log("flag", flag, str);
let caught = 0;
try {
  for (let i = 0; i < 10; i++) { caught = i; if (i === 4) throw new Error("stop"); }
} catch (e) {
  console.log("caught at", caught, (e as Error).message);
}

// (3) number-key writes (index, -1, 1.5) and push
const flags: boolean[] = [];
for (let i = 0; i < 6; i++) flags.push(true);
for (let j = 2; j < 6; j += 2) flags[j] = false;
(flags as any)[-1] = "neg";
(flags as any)[1.5] = "half";
flags.push(false);
console.log("flags", flags.length, flags.join(","), (flags as any)[-1], (flags as any)[1.5]);
const own: number[] = [];
const key = "pu" + "sh";
(own as any)[key] = (x: number) => { console.log("own push", x); return 0; };
own.push(7);
console.log("own", own.length);
