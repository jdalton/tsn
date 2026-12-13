// Constructor functions (`function F() { this.x = ... }`, `F.prototype.m = ...`, `new F`): an instance that reaches code
// the analysis does not follow takes its prototype's methods with it — that code may call them.
export {};
function Pt(this: any, x: number, y: number) { this.x = x; this.y = y; }
Pt.prototype.toJSON = function (this: any) { return { sum: this.x + this.y }; };
Pt.prototype.toString = function (this: any) { return "Pt(" + this.x + "," + this.y + ")"; };
Pt.prototype.valueOf = function (this: any) { return this.x * 10 + this.y; };
const P: any = Pt;
const a = new P(1, 2), b = new P(3, 4);
console.log(JSON.stringify([a, b]), String(a), `${b}`, a + 0, [b, a].sort((u: any, v: any) => u - v).map(String).join(" "));

// through a Map and an unknown callback: the method is found on the instance the Map gives back
function Op(this: any, n: number) { this.n = n; this.done = 0; }
Op.prototype.attempts = function (this: any) { return this.n + this.done; };
Op.prototype.run = function (this: any, fn: (k: number) => void) { const self = this; setTimeout(function () { self.done++; fn(self.attempts()); }, 0); };
const O: any = Op;
const m = new Map<string, any>();
m.set("a", new O(5));
const got: any = m.get("a");
got.run((k: number) => console.log("attempts", k, got.attempts()));

// a prototype replaced by another constructor's instance, the instance escaping through Reflect
function Base(this: any) { this.b = 1; }
Base.prototype.hello = function () { return "base hello"; };
function Derived(this: any) { (Base as any).call(this); this.d = 2; }
Derived.prototype = new (Base as any)();
Derived.prototype.bye = function () { return "derived bye"; };
const d: any = new (Derived as any)();
const f = Reflect.get(d, "hello");
console.log(f.call(d), Reflect.apply(Reflect.get(d, "bye"), d, []), d instanceof (Base as any), d.b, d.d);
