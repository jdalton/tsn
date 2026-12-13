export {};
// Library gaps third-party packages hit (bench/train/_fail/_min): each line is one of them.
// js-base64, luxon: Array.prototype methods on a string / on Array.prototype itself
const chars = Array.prototype.slice.call("ABCabc012");
console.log(chars.length, chars.join("|"), Array.prototype.map.call("xyz", (c: string) => c.toUpperCase()).join(""), Array.prototype.indexOf.call("hello", "l"));
console.log(JSON.stringify(Array.prototype.concat(...[[1], [2, 3]])), Array.isArray(Array.prototype), Array.prototype.slice.call(Array.prototype).length);
console.log(Array.prototype.join.call("abc", "-"), Array.prototype.includes.call("abc", "b"), Array.prototype.slice.call(5 as any).length, Array.prototype.lastIndexOf.call("hello", "l"));
// @iarna/toml: BigInt.asIntN of a string (ToBigInt)
const big: any = "9007199254740993";
console.log(String(BigInt.asIntN(64, big)), String(BigInt.asUintN(8, "257" as any)), String(BigInt.asIntN(8, true as any)), String(BigInt.asIntN(3, 7n)));
try { BigInt.asIntN(64, "1.5" as any); } catch (e: any) { console.log(e.name); }
try { BigInt.asIntN(64, 5 as any); } catch (e: any) { console.log(e.name, e.message); }
// libphonenumber-js (Babel's _construct): Reflect.construct with an array-like
class C { a: number; constructor(a: number) { this.a = a; } }
function make(Parent: any, args: any, Class: any) { return Reflect.construct.apply(null, arguments as any); }
console.log(make(C, [5], C).a, Reflect.construct(C, { length: 1, 0: 7 } as any).a);
try { Reflect.construct(C, 5 as any); } catch (e: any) { console.log(e.name); }
// change-case: toLocaleLowerCase / toLocaleUpperCase
const locale: any = undefined;
const lower = locale === false ? (input: string) => input.toLowerCase() : (input: string) => input.toLocaleLowerCase(locale);
const upper = (input: string) => input.toLocaleUpperCase(locale);
console.log(lower("ABC"), upper("abc"), ["Ab", "Cd"].map(lower).join(), "Straße".toLocaleUpperCase("en-US"), "ÀB".toLocaleLowerCase(["en", "de"]));
// bson: %TypedArray%.prototype[Symbol.toStringTag] on a value that is not a typed array
const tag = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype), Symbol.toStringTag)!.get!;
console.log(tag.call(new Uint8Array(2)), tag.call({}), tag.call(5), tag.call(new Float64Array(1)), tag.call([]));
// jsonschema: new URL of a value that is not a string
console.log(new URL(undefined as any, "resolve://").href, new URL(null as any, "http://a/b/").href, new URL(12 as any, "http://a/b/").href, new URL(new URL("http://x/y")).href, URL.canParse(undefined as any, "http://a/"));
// chevrotain: Object.groupBy / Map.groupBy
const O: any = Object, M: any = Map;
const grouped = O.groupBy([1, 2, 3, 4, 5], (x: number) => (x % 2 ? "odd" : "even"));
console.log(JSON.stringify(grouped), Object.getPrototypeOf(grouped), M.groupBy(["a", "bb", "cc"], (s: string) => s.length).get(2).join(","), JSON.stringify(O.groupBy(new Set(["x", "yy"]), (s: string, i: number) => s.length + i)));
// get-intrinsic: eval kept as a value
const table: any = { "%eval%": eval, "%parseInt%": parseInt };
console.log(typeof table["%eval%"], table["%parseInt%"]("42"), table["%eval%"](7));
let evalRefused = "";
try { table["%eval%"]("1 + 1"); } catch (e: any) { evalRefused = e.name; }
console.log(evalRefused === "" || evalRefused === "EvalError");
// validator (babel output): Object.prototype's methods through the global object
declare const toString: () => string;
declare const hasOwnProperty: (k: string) => boolean;
const api = { toString: toString };
console.log(typeof api.toString, api.toString.call([]), typeof hasOwnProperty);
try { (notDefinedAnywhere as any)(); } catch (e: any) { console.log(e.name, e.message); }
declare const notDefinedAnywhere: unknown;
// bezier-js: a compound assignment to a name that is not in scope, on a path that does not run
function on(hits: number[]): number | boolean {
  for (let i = 0, t = 0; i < hits.length; i++) t += hits[i];
  if (!hits.length) return false;
  // @ts-ignore
  return (t /= hits.length);
}
console.log(on([]));
try { on([1]); } catch (e: any) { console.log(e.name, e.message); }
function bump(): number {
  // @ts-ignore
  return undeclaredCounter++;
}
try { bump(); } catch (e: any) { console.log(e.name, e.message); }
(globalThis as any).undeclaredCounter = 4;
console.log(bump(), (globalThis as any).undeclaredCounter);
(globalThis as any).t = 10;
console.log(on([4]), (globalThis as any).t);
// @vue/reactivity: the well-known symbols from the own property names of Symbol
const names = Object.getOwnPropertyNames(Symbol);
const builtIn = names.filter(k => k !== "arguments" && k !== "caller").map(k => (Symbol as any)[k]).filter(v => typeof v === "symbol");
console.log(builtIn.length > 5, builtIn.includes(Symbol.iterator), names.slice(0, 18).join());
// fast-levenshtein: a well-formed locale no data exists for
const col = (Intl as any).Collator("generic", { sensitivity: "base" });
console.log(col.compare("a", "A"), col.compare("a", "b"));
