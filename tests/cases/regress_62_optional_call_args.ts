// A method call on a nullable object, x?.m(a(), b()): when x has a value the arguments are evaluated left to right; when x has no value none of the arguments are evaluated.
//(A bug during the merge: to order the arguments, they were moved before the "does x have a value" check, so they were evaluated even when there was no value).
// Also, void calls and throwing getters appearing in new master paths (JSON, templates, Math.max, array literals), and several ways of constructing arrays.
const log: string[] = [];
function flush(what: string): void { console.log(what, log.join(">")); log.length = 0; }
function mk(tag: string, s: string): string { log.push(tag); return s; }
function num(tag: string, n: number): number { log.push(tag); return n; }
class Acc {
  total = 0;
  add(a: number, b: number): number { this.total += a * 10 + b; return this.total; }
  note(s: string, t: string): void { log.push("note:" + s + t); }
  get risky(): number { if (this.total > 100) throw new Error("too big"); return this.total; }
  tags: string[] = [];
}
function maybe(tag: string, yes: boolean): Acc | undefined { log.push(tag); return yes ? new Acc() : undefined; }
// 1. x?.m(a(), b()): left to right when there is a value; the arguments are not evaluated when there is no value.
const r1 = maybe("r", true)?.add(num("a", 1), num("b", 2));
flush("opt some " + r1);
const r2 = maybe("r", false)?.add(num("a", 1), num("b", 2));
flush("opt none " + r2);
maybe("r", true)?.note(mk("a", "x"), mk("b", "y"));
flush("opt void");
maybe("r", false)?.note(mk("a", "x"), mk("b", "y"));
flush("opt void none");
const r3 = (maybe("r", true)?.add(num("a", 1), num("b", 2)) ?? num("c", -1)) + num("d", 5);
flush("opt ?? " + r3);
const acc: Acc | undefined = maybe("r", true);
const none: Acc | undefined = maybe("r", false);
const ss: string | undefined = mk("s", "a,b");
const r6 = ss?.split(mk("a", ",")).length;
flush("opt str " + r6);
// 2. void calls in various positions.
function nothing(tag: string): void { log.push(tag); }
console.log(nothing("a"), mk("b", "x"), nothing("c"));
flush("log void");
const u = nothing("a") ?? mk("b", "fallback");
flush("void ?? " + u);
const eqv = nothing("a") === undefined;
flush("void === " + eqv);
const tv = typeof nothing("a");
flush("typeof " + tv);
const js = JSON.stringify({ a: nothing("a"), b: num("b", 1) });
flush("void json " + js);
// 3. A getter that throws.
const big = new Acc();
big.add(50, 1);
try { console.log(mk("a", "before"), big.risky, mk("b", "after")); } catch (e) { flush("caught " + (e as Error).message); }
try { const s = "v=" + big.risky + mk("b", "tail"); console.log(s); } catch (e) { flush("caught2 " + (e as Error).message); }
try { const v = [num("a", 1), big.risky, num("b", 2)]; console.log(v.length); } catch (e) { flush("caught3 " + (e as Error).message); }
try { const j = JSON.stringify({ r: big.risky }); console.log(j); } catch (e) { flush("caught4 " + (e as Error).message); }
try { const t = `${mk("a", "x")}${big.risky}${mk("b", "y")}`; console.log(t); } catch (e) { flush("caught5 " + (e as Error).message); }
try { const m = Math.max(num("a", 1), big.risky); console.log(m); } catch (e) { flush("caught6 " + (e as Error).message); }
// 4. Array construction.
const filled = new Array<number>(num("a", 3)).fill(num("b", 7));
flush("fill " + filled.join(","));
const from = Array.from({ length: num("a", 3) }, (_, i) => i * 2);
flush("from " + from.join(","));
const neg = new Array<number>(2).fill(-1);
console.log(neg.join(","));
// 5. Condition, comma, logical.
const cnd = num("a", 1) > num("b", 0) ? mk("c", "yes") : mk("d", "no");
flush("cond " + cnd);
const lg = (num("a", 0) || num("b", 2)) + (num("c", 3) && num("d", 4));
flush("logic " + lg);
// 6. Functions stored in fields.
const holder = { f: (a: number, b: number) => a - b };
const hv = holder.f(num("a", 5), num("b", 3));
flush("field fn " + hv);
// 7. new
class Pair { a: number; b: string; constructor(a: number, b: string) { this.a = a; this.b = b; } }
const p = new Pair(num("a", 1), mk("b", "z"));
flush("new " + p.a + p.b);
// 8. Spread.
function sum3(a: number, b: number, c: number): number { return a + b + c; }
const sp = sum3(num("a", 1), num("b", 2), num("c", 3));
flush("call " + sp);
const merged = [...[num("a", 1)], num("b", 2), ...[num("c", 3)]];
flush("spread " + merged.join(","));
