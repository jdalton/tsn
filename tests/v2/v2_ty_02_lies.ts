export {};
// tsn-types: debug
// Debug builds (src/types.rs): a value that is not what its type says throws where it arrives.
interface User { name: string; age: number; tags: string[]; opt?: boolean; home: { city: string; zip: number } }
function attempt(what: string, f: () => unknown): void {
  try { f(); console.log(what, "ok"); } catch (e) { console.log(what, "->", (e as Error).name, (e as Error).message); }
}
attempt("missing field", () => JSON.parse('{"name":"a","tags":["x"]}') as User);
attempt("element", () => JSON.parse('{"name":"a","age":1,"tags":["x",3],"home":{"city":"c","zip":1}}') as User);
attempt("nested", () => JSON.parse('{"name":"a","age":1,"tags":[],"home":{"city":"c"}}') as User);
attempt("optional", () => JSON.parse('{"name":"a","age":1,"tags":[],"opt":"no","home":{"city":"c","zip":1}}') as User);
attempt("fits", () => JSON.parse('{"name":"a","age":1,"tags":[],"home":{"city":"c","zip":1},"more":1}') as User);
attempt("annotated", () => { const u: User = JSON.parse("[1]"); return u; });
function len(s: string): number { return s.length; }
attempt("param", () => len([1, 2] as any));
const xs: number[] = [1, 2];
function dbl(x: number): number { return x * 2; }
attempt("undefined element", () => dbl(xs[5]));
const m = new Map<string, number>();
attempt("non-null", () => m.get("k")!);
attempt("callable", () => { const o = { f: "no" } as any as { f: () => void }; return o; });
class Box { v = 1; get twice(): number { return this.v * 2; } m(): string { return "m" + this.v; } }
function box(b: Box): number { return b.twice; }
attempt("instance", () => box(new Box()));
attempt("not an instance", () => box({ v: "s" } as any));
async function load(): Promise<{ n: number }> { return JSON.parse('{"n":"1"}'); }
await load().then((r) => r.n).catch((e: Error) => console.log("promise ->", e.message));
attempt("union", () => JSON.parse('{"kind":"b","n":1}') as { kind: string; s: string } | { kind: string; n: number });
attempt("bad union", () => JSON.parse('{"kind":"b"}') as { kind: string; s: string } | { kind: string; n: number });
//= missing field -> TypeError type mismatch at main.ts:8:32 (as): expected User, got Object { name, tags }, whose age is undefined
//= element -> TypeError type mismatch at main.ts:9:26 (as): expected User, got Object { name, age, tags, home }, whose tags[1] is number 3
//= nested -> TypeError type mismatch at main.ts:10:25 (as): expected User, got Object { name, age, tags, home }, whose home.zip is undefined
//= optional -> TypeError type mismatch at main.ts:11:27 (as): expected User, got Object { name, age, tags, opt, home }, whose opt is string "no"
//= fits ok
//= annotated -> TypeError type mismatch at main.ts:13:46 (as): expected User, got array of length 1, whose name is undefined
//= param -> TypeError type mismatch at main.ts:14:14 (param): expected string, got array of length 2
//= undefined element -> TypeError type mismatch at main.ts:17:14 (param): expected number, got undefined
//= non-null -> TypeError type mismatch at main.ts:20:27 (nonnull): expected number, got undefined
//= callable -> TypeError type mismatch at main.ts:21:39 (as): expected { f: () => void; }, got Object { f }, whose f is string "no"
//= instance ok
//= not an instance -> TypeError type mismatch at main.ts:23:14 (param): expected Box, got Object { v }, whose v is string "s"
//= promise -> type mismatch at main.ts:27:20 (ctx): expected { n: number; }, got Object { n }, whose n is string "1"
//= union ok
//= bad union -> TypeError type mismatch at main.ts:29:28 (as): expected { kind: string; s: string; } | { kind: string; n: number; }, got Object { kind }, whose s is undefined
