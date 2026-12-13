// What kept jsbn's BigInteger instances out of the solve (bigint-crypto): Array.prototype's methods taken as unknown because
// a library read a prototype (`Object.getPrototypeOf(v)`) or put a property of a name Array.prototype does not have on a
// prototype it could not tell from Array.prototype; `this[i]` on a plain object read as "any key" (its contents leaked, the
// object escaped once it grew); a Top value in an instance's field read as "maybe a getter"; `n.toString(16)` on a number
// giving an unknown value. What must stay right: the reads, what such a prototype write does to arrays, number-named
// properties of the object, its prototypes and Object.prototype, accessors defined later.
"use strict";
export {};
// getPrototypeOf, read only
function plain(v: any): string {
  const p = Object.getPrototypeOf(v);
  return p !== null && typeof p.constructor === "function" ? p.constructor.name : "Object";
}
console.log(plain([]), plain({}), plain(new Map()), plain(Object.create(null)), Object.getPrototypeOf([]) === Array.prototype);
// a free name on a prototype the solve cannot tell from Array.prototype (constructors taken from an array), assigned and
// defined
function F1(this: any) { this.k = 1; }
function F2(this: any) { this.k = 2; }
class F3 { k = 3; }
const ctors: any[] = [F1, F2, F3];
for (const C of ctors) {
  C.prototype.tagName = "tag-" + C.name;
  Object.defineProperty(C.prototype, "tagged", { value: true, writable: false, enumerable: false, configurable: true });
}
const xs = [3, 1, 2];
const f2 = new (F2 as any)();
console.log(f2.tagName, f2.tagged, new F3().k, (new F3() as any).tagName, (xs as any).tagName, xs.map(x => x * 2).join(), xs.filter(x => x > 1).length);
// a class with a getter (its prototype is no array's)
class Box {
  constructor(public v: number) {}
  get twice(): number { return this.v * 2; }
}
console.log(new Box(4).twice);
// callbacks of map on a literal array: the objects they make do not escape
function Num(this: any, s: string, b: number) { this.s = s; this.v = parseInt(s, b); }
Num.prototype.dbl = function (this: any) { return this.v * 2; };
const nums = ["ff", "10", "7"].map(p => new (Num as any)(p, 16));
console.log(nums.map(n => n.dbl()).join(), nums[0].s);
// digits at number keys of the object itself (jsbn): own, through the prototype, undefined past the end
function Big(this: any, n: number) { this.t = 0; for (let i = 0; i < n; i++) this[this.t++] = i * 3; }
Big.prototype[5] = "proto5";
Big.prototype.sum = function (this: any) { let s = 0; for (let i = 0; i < this.t; i++) s += this[i]; return s; };
Big.prototype.copyTo = function (this: any, r: any) { for (let i = this.t - 1; i >= 0; --i) r[i] = this[i]; r.t = this.t; };
const b1 = new (Big as any)(4), b2 = new (Big as any)(0);
b1.copyTo(b2);
console.log(b1.sum(), b2.sum(), b2[3], b2[5], b2[9], b2.t, Object.keys(b2).join());
// objects at number keys: the read gives the object itself
const holder: any = { t: 0 };
for (let i = 0; i < 3; i++) holder[i] = { i };
const got = holder[1];
got.i = 41;
console.log(holder[1].i + 1, holder[0].i, holder[2].i);
// number-named keys spelled as names, and the keys `undefined` / `null`
const named: any = { "2": "two", "1.5": "one and a half", undefined: "u", null: "n" };
named["9"] = "nine";
const keyOf = (i: number): any => (i == 0 ? undefined : i == 1 ? null : i == 2 ? 2 : i == 3 ? 1.5 : 9);
for (let i = 0; i < 5; i++) console.log(i, named[keyOf(i)]);
// a field holding an unknown value is not a getter; an accessor defined later runs
function Rec(this: any, j: string) { this.data = JSON.parse(j); }
Rec.prototype.kind = "rec";
const rec = new (Rec as any)('{"a":[1,2,3]}');
console.log(rec.kind, rec.data.a.length);
let ran = 0;
Object.defineProperty(rec, "late", { get() { ran++; return "late-" + this.kind; } });
console.log(rec.late, ran);
// toString / toFixed of numbers, booleans and bigints
let hex = "";
for (let i = 0; i < 6; i++) hex += (i * 51).toString(16) + (i % 2 == 0).toString();
console.log(hex, (3.14159).toFixed(2), (1234.5).toExponential(1), (0.000123).toPrecision(2), (255n).toString(2), hex.length);
