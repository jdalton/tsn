// Test several patterns involving uncertain types: using an as assertion directly, && and || mixing numbers and booleans, instanceof a built-in class, and calling a nullable function after asserting.
declare const BRAND: unique symbol;
type Check = (v: unknown) => boolean;
interface Options { default?: null; label?: string }

const REQUIRED = 1;
const INHERITED = 2;

function describe(flags: number, present: boolean): string {
  let out = "";
  if (flags & REQUIRED && present) out += "req+present ";
  if (flags & INHERITED || present) out += "inh|present ";
  const picked = (flags & 4) || present;
  out += typeof picked;
  return out;
}

function classify(v: unknown): string {
  if (v instanceof Uint8Array) return "bytes";
  if (v instanceof Array) return "array:" + v.length;
  if (v instanceof Date) return "date";
  if (typeof v === "number") return "num:" + ((v as number) & 7);
  return "other";
}

function indirect(slot: { check: Check | undefined }): Check {
  return (v) => (slot.check as Check)(v);
}

function withDefaults(options: Options = {}): string {
  return (options.label ?? "none") + ":" + (options.default === null ? "null" : "unset");
}

const slot: { check: Check | undefined } = { check: undefined };
const viaSlot = indirect(slot);
slot.check = (v) => typeof v === "string";
console.log(describe(1, true), "|", describe(1, false), "|", describe(2, false), "|", describe(4, false), "|", describe(0, true));
console.log(classify([1, 2, 3]), classify("x"), classify(13), classify(null), classify({ a: 1 }));
console.log(viaSlot("s"), viaSlot(5), withDefaults(), withDefaults({ label: "L" }), withDefaults({ default: null }));
const raw: unknown = "hello";
const text = raw as string;
const maybe: number | undefined = 41;
console.log(text.length, (maybe as number) + 1, [1, 2] instanceof Array, "s" as unknown === raw);
