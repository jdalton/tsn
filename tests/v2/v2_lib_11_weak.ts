export {};

// WeakMap / WeakSet (object keys only, no size or iteration, inspect hides the entries); Function.prototype.call/apply/bind
const wk1 = { id: 1 }, wk2 = { id: 2 };
const wm = new WeakMap<object, string>([[wk1, "one"]]);
wm.set(wk2, "two");
const ws = new WeakSet<object>([wk1]);
console.log(wm.get(wk1), wm.get(wk2), wm.get({}), wm.has(wk2), wm.delete(wk2), wm.has(wk2), wm.get(1 as any), wm.has("x" as any));
console.log(ws.has(wk1), ws.has(wk2), ws.add(wk2) === ws, ws.has(wk2), ws.delete(wk1), ws.has(wk1));
console.log(wm, ws, [wm], Object.prototype.toString.call(wm), Object.prototype.toString.call(ws));

function greet(this: any, a: string, b: string) { return this.name + ":" + a + b; }
const who = { name: "w" };
console.log(greet.call(who, "x", "y"), greet.apply(who, ["p", "q"]), greet.apply(who, undefined as any).length);
const bound = greet.bind(who, "B");
console.log(bound("c"), bound.name, typeof bound, bound);
function Pair(this: any, a: number, b: number) { this.a = a; this.b = b; }
const P1: any = (Pair as any).bind(null, 1);
const pr = new P1(2);
console.log(pr.a, pr.b, pr instanceof (Pair as any));
console.log(Math.max.apply(null, [3, 9, 2]), Array.prototype.slice.call([1, 2, 3], 1));
