export {};
// util.inherits: ctor.prototype's prototype becomes superCtor.prototype, and ctor.super_ is superCtor (not enumerable).
import * as util from "node:util";
import { EventEmitter } from "node:events";

interface Named { name: string; hello(): string; }

function Base(this: Named, name: string): void {
  this.name = name;
}
Base.prototype.hello = function (this: Named): string {
  return "hello " + this.name;
};

function Derived(this: Named, name: string): void {
  (Derived as unknown as { super_: Function }).super_.call(this, name + "!");
}
util.inherits(Derived, Base);
Derived.prototype.twice = function (this: Named): string {
  return this.hello() + " " + this.hello();
};

const D = Derived as unknown as { new (name: string): Named & { twice(): string }; super_: unknown };
const d = new D("x");
console.log(d.hello(), "|", d.twice());
console.log(d instanceof (Base as unknown as { new (): object }), d instanceof D);
console.log(D.super_ === Base, Object.keys(Derived), Object.getPrototypeOf(Derived.prototype) === Base.prototype);
console.log(Derived.prototype.constructor === Derived);
const sd = Object.getOwnPropertyDescriptor(Derived, "super_")!;
console.log(sd.writable, sd.enumerable, sd.configurable);

// an instance made before, and one of a class that already has members
class Plain {
  own(): string { return "own"; }
}
const before = new Plain();
util.inherits(Plain, EventEmitter);
const em = before as unknown as EventEmitter & Plain;
console.log(em.own(), typeof em.on, em instanceof EventEmitter);
em.on("a", (v: number) => console.log("a", v));
console.log(em.emit("a", 1), em.emit("b"));

function tryIt(f: () => void): void {
  try {
    f();
    console.log("no error");
  } catch (e) {
    const x = e as Error & { code?: string };
    console.log(x.name, x.code, x.message);
  }
}
const bad = util.inherits as (a: unknown, b: unknown) => void;
tryIt(() => bad(undefined, Base));
tryIt(() => bad(null, Base));
tryIt(() => bad(Derived, undefined));
tryIt(() => bad(Derived, null));
tryIt(() => bad(Derived, () => 1));
tryIt(() => bad(Derived, {}));
