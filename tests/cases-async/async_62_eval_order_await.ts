// Evaluation order in async functions: await and other side-effecting subexpressions appearing together in arguments, addition chains, console.log, concatenation, templates,
// array and object literals, integer expressions, compound assignment, and array element assignment must all evaluate left to right
//(added after merging w-fix4 and master; on master the last case "two-segment concatenation where one segment is a number" is reversed).
const log: string[] = [];
function flush(what: string): void { console.log(what, log.join(">")); log.length = 0; }
function mk(tag: string, s: string): string { log.push(tag); return s; }
function num(tag: string, n: number): number { log.push(tag); return n; }
async function later(tag: string, n: number): Promise<number> { log.push(tag); return n; }
function add(a: number, b: number): number { return a + b; }
async function main(): Promise<void> {
  const a = add(num("a", 1), await later("b", 2));
  flush("await arg " + a);
  const b = (await later("a", 1)) + num("b", 2) + (await later("c", 3));
  flush("await sum " + b);
  console.log(mk("a", "x"), await later("b", 2), mk("c", "y"));
  flush("log");
  const s = mk("a", "<") + (await later("b", 7)) + mk("c", ">");
  flush("concat " + s);
  const t = `${mk("a", "<")}${await later("b", 7)}${mk("c", ">")}`;
  flush("tpl " + t);
  const xs = [num("a", 1), await later("b", 2), num("c", 3)];
  flush("arr " + xs.join(","));
  const o = { p: num("a", 1), q: await later("b", 2), r: num("c", 3) };
  flush("obj " + o.p + o.q + o.r);
  const len = mk("a", "abc").length + mk("b", "de").length + (await later("c", 1));
  flush("len " + len);
  let total = 0;
  total += await later("a", 5);
  total += num("b", 1) + (await later("c", 2));
  flush("total " + total);
  const all = await Promise.all([later("a", 1), later("b", 2)]);
  flush("all " + all.join(","));
  const tbl = [10, 20, 30];
  tbl[num("a", 1)] = await later("b", 99);
  flush("store " + tbl.join(","));
  const parts = mk("a", "p") + num("b", 1);
  flush("two " + parts);
}
main();
