export {};
// objects as arguments (ToNumber in order, a throw stops it); a program that replaces Math.max: calls of it are calls of the new function
const log: string[] = [];
const o1 = { valueOf() { log.push("o1"); return 5; } };
const o2 = { valueOf() { log.push("o2"); return -5; } };
console.log(Math.min(o1 as any, o2 as any), Math.max(o2 as any, o1 as any), Math.imul(o1 as any, o2 as any), log.join(","));
const bad = { valueOf() { throw new Error("no"); } };
try { Math.max(o1 as any, bad as any); } catch (e) { console.log("threw", (e as Error).message, log.join(",")); }
try { Math.min(bad as any, o2 as any); } catch (e) { console.log("threw", (e as Error).message, log.join(",")); }
const m = Math.max;
let calls = 0;
(Math as any).max = (a: number, b: number) => { calls++; return m(a, b) * 10; };
let s = 0;
for (let i = 0; i < 100; i++) s += Math.max(i, 50) + Math.min(i, 50);
console.log(s, calls);
const g = globalThis as any;
const M = g.Math;
g.Math = { min: (a: number, b: number) => a + b, max: M.max, imul: M.imul };
console.log(Math.min(2, 3), Math.imul(3, 4));
g.Math = M;
console.log(Math.min(2, 3));
