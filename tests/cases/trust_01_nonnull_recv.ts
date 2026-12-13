// A lying `!` / `as` used directly as a receiver: Node throws TypeError at the member read; tsn checks the receiver and throws the same (it used to dereference NULL)
interface P { a: number; b: number; c: string; d: number; e: number }
class C { v = 1; get(): number { return this.v; } }
const m = new Map<string, P>([["k", { a: 1, b: 2, c: "c", d: 4, e: 5 }]]);
const mc = new Map<string, C>([["k", new C()]]);
const ms = new Map<string, string>();
function need(ok: boolean): void { if (!ok) throw new Error("unreachable"); }
need(true);
for (const key of ["k", "x"]) {
  try { console.log((m.get(key) as P).a); } catch (e) { console.log("as", e instanceof TypeError, (e as Error).message); }
  try { console.log(m.get(key)!.c); } catch (e) { console.log("!", e instanceof TypeError, (e as Error).message); }
  try { console.log(mc.get(key)!.get()); } catch (e) { console.log("method", e instanceof TypeError, (e as Error).message); }
}
try { console.log((ms.get("x") as string).toUpperCase()); } catch (e) { console.log("str", e instanceof TypeError, (e as Error).message); }
const re = /(\d+)/;
try { console.log(re.exec("none")![1]); } catch (e) { console.log("match", e instanceof TypeError, (e as Error).message); }
// inside a function: the caller must see the exception (the function is no longer summarized as non-throwing)
function firstA(key: string): number { return m.get(key)!.a; }
function viaParam(p: P): number { return p.a; }
try { console.log(firstA("k")); console.log(firstA("x")); } catch (e) { console.log("fn", e instanceof TypeError, (e as Error).message); }
try { console.log(viaParam(m.get("k")!)); } catch (e) { console.log("param", e instanceof TypeError); }
