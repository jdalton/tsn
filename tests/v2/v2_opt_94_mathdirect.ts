// Math.clz32 / Math.sign called directly (IPred::MathFn / MathFnV), Math.max / min of three and more arguments (GNative)
const xs: any[] = [0, -0, 1, -1, 0.5, -0.5, 2 ** 31, 2 ** 32, 2 ** 32 + 5, -(2 ** 31), NaN, Infinity, -Infinity, 1e300, 7, 255, 65536];
const o: any[] = [];
for (const x of xs) o.push(Math.clz32(x), Object.is(Math.sign(x), -0) ? "-0" : Math.sign(x));
let n = 0;
for (let i = 1; i < 100000; i *= 3) n += Math.clz32(i) * Math.sign(i - 50);
o.push(n);
const v = { valueOf() { o.push("valueOf"); return 12; } };
o.push(Math.clz32(v as any), Math.sign(v as any), Math.clz32("8" as any), Math.sign("-3" as any));
o.push(Math.max(1, 5, 3), Math.min(4, -2, 9, 0), Math.max(1, NaN, 3), Object.is(Math.max(-0, 0, -0), 0), Object.is(Math.min(0, -0, 0), -0), Math.max(1, 2, v as any));
console.log(JSON.stringify(o));
// Object.hasOwn / String.fromCodePoint / Date.UTC called as the natives
const ho: any = { a: 1 };
const r2: any[] = [Object.hasOwn(ho, "a"), Object.hasOwn(ho, "toString"), Object.hasOwn([1], 0), Object.hasOwn("ab" as any, 1)];
try { Object.hasOwn(null as any, "a"); } catch (e) { r2.push((e as Error).constructor.name); }
r2.push(String.fromCodePoint(65, 0x1f600, 66).length, String.fromCodePoint());
try { String.fromCodePoint(-1); } catch (e) { r2.push((e as Error).constructor.name); }
r2.push(Date.UTC(2020, 1, 29), Date.UTC(2020), Date.UTC(NaN), Date.UTC(99, 0));
let su = 0;
for (let i = 0; i < 1000; i++) su += (Object.hasOwn(ho, i & 1 ? "a" : "b") ? 1 : 0) + String.fromCodePoint(65 + (i % 26)).charCodeAt(0) + Date.UTC(2000, i % 12) / 1e12;
r2.push(su);
console.log(JSON.stringify(r2));
