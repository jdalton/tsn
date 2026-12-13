export {};
// for await: async generators, async iterables, sync iterables (values awaited), break / throw closing, destructuring
const log: string[] = [];
async function* agen(n: number) {
  try { for (let i = 0; i < n; i++) { await null; yield i; } } finally { log.push("agen finally"); }
}
function asyncCounter(n: number) {
  let i = 0;
  return {
    [Symbol.asyncIterator]() {
      return {
        next: () => Promise.resolve(i < n ? { value: ++i, done: false } : { value: undefined, done: true }),
        return: async () => { log.push("return " + i); return { value: undefined, done: true }; },
      };
    },
  };
}
// (made at module level: v2opt's call-site specialization skips async resume bodies, see REPORT-v2syn §2.13)
const C = [asyncCounter(3), asyncCounter(5), asyncCounter(5), asyncCounter(5), asyncCounter(5)];
async function main() {
  for await (const x of agen(3)) log.push("a" + x);
  for await (const x of agen(5)) { if (x === 1) break; log.push("b" + x); }
  for await (const x of C[0]) log.push("c" + x);
  for await (const x of C[1]) { if (x === 2) break; log.push("d" + x); }
  try { for await (const x of C[2]) { if (x === 2) throw new Error("boom"); } } catch (e) { log.push("caught " + (e as Error).message); }
  for await (const x of [Promise.resolve("p1"), "v2", new Promise<string>((r) => setTimeout(() => r("p3"), 1))]) log.push(x);
  for await (const ch of "hé") log.push(ch);
  for await (const [k, v] of new Map([["k", 1]])) log.push(k + v);
  let sum = 0;
  for await (const x of agen(4)) { if (x % 2) continue; sum += x; }
  log.push("sum " + sum);
  outer: for (const r of [1, 2]) {
    for await (const x of C[2 + r]) { if (x === r) continue outer; log.push("r" + r + x); }
  }
  async function* relay() { for await (const x of agen(2)) yield x * 10; }
  for await (const x of relay()) log.push("relay " + x);
  try { for await (const _ of 5 as any) {} } catch (e) { log.push((e as Error).constructor.name); }
  const bad = { [Symbol.asyncIterator]() { return { next: () => Promise.resolve(42) }; } };
  try { for await (const _ of bad as any) {} } catch (e) { log.push((e as Error).message); }
  console.log(log.join(" | "));
}
main();
