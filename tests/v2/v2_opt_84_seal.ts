// opt seal (src/predict_seal.rs, rt/tsn2_closed.h): the built-ins are sealed at run time; the patches the program makes
// in plain sight (the exception table) and the whitelisted statics still work, and the facts of their keys are not assumed
export {};
declare global {
  interface String { shout(): string }
  interface Array<T> { last: T | undefined }
  interface SymbolConstructor { readonly observable: symbol }
  interface ErrorConstructor { stackTraceLimit: number }
}
String.prototype.shout = function (this: string) { return this.toUpperCase() + "!"; };
console.log("abc".shout(), ["x", "y"].map((s) => s.shout()).join(","));
Object.defineProperty(Array.prototype, "last", { get(this: unknown[]) { return this[this.length - 1]; }, configurable: true });
console.log([1, 2, 3].last, ([] as number[]).last);
const o: Record<string, unknown> = {};
console.log("last" in o, (o as { last?: unknown }).last);
Error.stackTraceLimit = 5;
console.log(Error.stackTraceLimit);
(Symbol as { observable?: symbol }).observable ??= Symbol("observable");
console.log(typeof Symbol.observable);
// the whitelist: reflect-metadata's way of installing its functions (a helper, keys the compiler does not see at the write)
function makeExporter(target: object) {
  return (key: string, value: unknown) => {
    if (typeof (target as Record<string, unknown>)[key] !== "function") Object.defineProperty(target, key, { configurable: true, writable: true, value });
  };
}
const exporter = makeExporter(Reflect);
const fns: Record<string, () => string> = { defineMetadata: (): string => "dm", getMetadata: (): string => "gm", decorate: (): string => "dec" };
for (const k of Object.keys(fns)) exporter(k, fns[k]);
console.log((Reflect as unknown as Record<string, () => string>).defineMetadata(), (Reflect as unknown as { getMetadata(): string }).getMetadata(), typeof Reflect.ownKeys);
// reads are always allowed: computed reads of `prototype`, a definer read and called on the program's own object
const names = ["prototype", "constructor"];
const P = (String as unknown as Record<string, { charAt?: unknown }>)[names[0]];
console.log(typeof P.charAt, P === String.prototype);
const def = (Object as unknown as Record<string, Function>)["define" + "Property"];
const mine: { z?: number } = {};
def(mine, "z", { value: 7, enumerable: true });
console.log(JSON.stringify(mine));
// the program's own subclass and objects with built-in prototypes stay writable
class MyErr extends Error { static extra = 1; }
(MyErr as unknown as { stackTraceLimit: number }).stackTraceLimit = 3;
const plain = Object.create(Array.prototype) as { tag?: string };
plain.tag = "own";
console.log(MyErr.extra, plain.tag, Object.keys(plain));
// a patched method runs through the facts it changes: charCodeAt replaced in plain sight
const orig = String.prototype.charCodeAt;
let calls = 0;
String.prototype.charCodeAt = function (this: string, i: number) { calls++; return orig.call(this, i); };
let h = 0;
for (const s of ["ab", "cd"]) for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
console.log(h, calls);
