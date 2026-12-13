// The old "fix the prototype chain" pattern in a constructor: with no subclass, nothing changes
export class DecodeError extends Error {
  constructor(message: string) {
    super(message);
    const proto: typeof DecodeError.prototype = Object.create(DecodeError.prototype);
    Object.setPrototypeOf(this, proto);
    Object.defineProperty(this, "name", { configurable: true, enumerable: false, value: DecodeError.name });
  }
}
class Other extends Error {
  code = 7;
  constructor(m: string) {
    super(m);
    Object.setPrototypeOf(this, Other.prototype);
    this.code = 8;
  }
  hint() { return "h" + this.code; }
}
try {
  throw new DecodeError("bad");
} catch (e) {
  console.log(e instanceof DecodeError, e instanceof Error, (e as Error).name, (e as Error).message, String(e));
}
const o = new Other("x");
console.log(o instanceof Other, o.name, o.hint(), String(o));
// Elsewhere a dictionary unrelated to Error is written by a computed key: it doesn't affect the read-only name above
const counts: Record<string, number> = {};
for (const k of ["name", "x", "name"]) counts[k] = (counts[k] ?? 0) + 1;
console.log(JSON.stringify(counts));
