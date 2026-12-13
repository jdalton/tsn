// Bug (same kind as bug4 report 2.1, not hit by w-fix4 at the time): the object and key of delete f()[g()] are placed side by side directly into one call's arguments,
// with the order determined by the C compiler (gcc goes right to left). Guard these together with other side-by-side evaluation patterns: in, **, dictionary reads/writes and compound assignment,
// Set / Map methods, nested array literals, object spread, ?:, unary operations, array indexOf / slice / splice / includes, Math functions, toFixed, parseInt.
const log: string[] = [];
function flush(what: string): void { console.log(what, log.join(">")); log.length = 0; }
function mk(tag: string, s: string): string { log.push(tag); return s; }
function num(tag: string, n: number): number { log.push(tag); return n; }
const dict: Record<string, number> = { a: 1, b: 2 };
function getDict(tag: string): Record<string, number> { log.push(tag); return dict; }
const i1 = mk("a", "a") in getDict("b");
flush("in " + i1);
const d1 = delete getDict("a")[mk("b", "b")];
flush("delete " + d1 + " " + Object.keys(dict).join(","));
const pw = num("a", 2) ** num("b", 5);
flush("pow " + pw);
const cm = (num("a", 1), num("b", 2));
flush("comma " + cm);
getDict("a")[mk("b", "z")] = num("c", 26);
flush("dict store " + dict["z"]);
getDict("a")[mk("b", "z")] += num("c", 4);
flush("dict += " + dict["z"]);
const r1 = getDict("a")[mk("b", "z")] + getDict("c")[mk("d", "a")];
flush("dict read " + r1);
const e1 = Object.entries(getDict("a")).length + Object.keys(getDict("b")).length;
flush("entries " + e1);
const st = new Set<number>();
st.add(num("a", 1)).add(num("b", 2));
const h1 = st.has(num("a", 1)) && st.has(num("b", 3));
flush("set " + h1);
const mp = new Map<string, number[]>();
mp.set(mk("a", "k"), [num("b", 1), num("c", 2)]);
flush("map " + (mp.get(mk("a", "k")) ?? []).length);
const nested = [[num("a", 1), num("b", 2)], [num("c", 3)]];
flush("nested " + nested.length);
const o2 = { ...{ p: num("a", 1) }, q: num("b", 2), r: mk("c", "s") };
flush("spread obj " + o2.p + o2.q + o2.r);
const tern = (num("a", 1) > 0 ? mk("b", "y") : mk("c", "n")) + mk("d", "!");
flush("tern " + tern);
const neg = -num("a", 1) + +num("b", 2) - num("c", 3);
flush("unary " + neg);
const cmp3 = num("a", 1) < num("b", 2) === (num("c", 3) > num("d", 2));
flush("cmp " + cmp3);
const idx2 = [10, 20, 30].indexOf(num("a", 20), num("b", 0));
flush("arr indexOf " + idx2);
const sl = [1, 2, 3, 4].slice(num("a", 1), num("b", 3)).concat([num("c", 9)]);
flush("arr slice " + sl.join(","));
const sp2 = [5, 6, 7, 8];
const removed = sp2.splice(num("a", 1), num("b", 2), num("c", 0), num("d", 0));
flush("splice " + removed.join(",") + " " + sp2.join(","));
const inc = [1, 2, 3].includes(num("a", 2), num("b", 0));
flush("includes " + inc);
const mx = Math.max(num("a", 1), num("b", 5), num("c", 3));
flush("max3 " + mx);
const hy = Math.pow(num("a", 2), num("b", 3)) + Math.min(num("c", 4), num("d", 1));
flush("pow/min " + hy);
const tf = num("a", 3.14159).toFixed(num("b", 2)) + mk("c", "!");
flush("toFixed " + tf);
const pi = parseInt(mk("a", "ff"), num("b", 16));
flush("parseInt " + pi);
