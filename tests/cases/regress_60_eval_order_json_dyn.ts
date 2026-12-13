// Evaluation order (added after merging w-fix4 and master): JSON.stringify arguments, binary operations on dynamic values (any),
// indexing and members on dynamic values, array/object literals, Map methods. These are paths added later on master,
// when two side-effecting subexpressions are side by side, they must be evaluated left to right per JavaScript's rules (C does not guarantee this).
const log: string[] = [];
function flush(what: string): void { console.log(what, log.join(">")); log.length = 0; }
function mk(tag: string, s: string): string { log.push(tag); return s; }
function num(tag: string, n: number): number { log.push(tag); return n; }
function dyn(tag: string, text: string): any { log.push(tag); return JSON.parse(text); }
interface Pt { x: number; y: number }
function pt(tag: string): Pt { log.push(tag); return { x: 1, y: 2 }; }
// 1. JSON.stringify arguments.
const s1 = JSON.stringify(pt("a"), null, num("b", 2));
flush(s1.length + "");
const s2 = JSON.stringify([num("a", 1), num("b", 2), num("c", 3)]);
flush(s2);
const s3 = JSON.stringify({ p: num("a", 1), q: mk("b", "s"), r: [num("c", 3), num("d", 4)] });
flush(s3);
// 2. Binary operations on dynamic values.
const d1 = dyn("a", "3") + dyn("b", "4");
flush(String(d1));
const d2 = dyn("a", "\"x\"") + dyn("b", "\"y\"");
flush(String(d2));
const d3 = dyn("a", "10") - num("b", 4);
flush(String(d3));
const d4 = dyn("a", "10") < dyn("b", "20");
flush(String(d4));
const d5 = dyn("a", "1") === dyn("b", "1");
flush(String(d5));
const d6 = num("a", 2) * dyn("b", "21");
flush(String(d6));
// 3. Members, indexing, and calls on dynamic values.
const d7 = dyn("a", "{\"k\":{\"v\":7}}")[mk("b", "k")][mk("c", "v")];
flush(String(d7));
const d8 = dyn("a", "[10,20,30]")[num("b", 1)];
flush(String(d8));
const o: any = dyn("a", "{}");
o[mk("b", "key")] = num("c", 5);
flush(JSON.stringify(o));
o.total = num("a", 1) + num("b", 2);
flush(JSON.stringify(o));
// 4. JSON.parse arguments, dynamic values in templates.
const t1 = `${dyn("a", "1")}:${dyn("b", "\"z\"")}:${num("c", 3)}`;
flush(t1);
const t2 = mk("a", "<") + dyn("b", "true") + mk("c", ">");
flush(t2);
// 5. An object with a getter going through stringify; throws must be caught.
class Cfg { get bad(): number { throw new Error("bad getter"); } ok = 1; }
try { const c = new Cfg(); console.log(c.ok + c.bad); } catch (e) { console.log("caught", (e as Error).message); }
// 6. Order in array literals / object literals.
const arr = [mk("a", "1"), mk("b", "2"), `${mk("c", "3")}${mk("d", "4")}`];
flush(arr.join(""));
const obj = { a: num("a", 1), b: num("b", 2), c: num("c", 3) + num("d", 4) };
flush(JSON.stringify(obj));
// 7. Map / Set
const m = new Map<string, number>();
m.set(mk("a", "k1"), num("b", 1)).set(mk("c", "k2"), num("d", 2));
flush(String(m.size));
const g1 = (m.get(mk("a", "k1")) ?? num("x", 0)) + (m.get(mk("b", "k2")) ?? num("y", 0));
flush(String(g1));
