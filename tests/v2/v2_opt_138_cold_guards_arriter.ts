// Code size where no loop runs: a property get / set of an unescaped object with a predicted shape (IPred::Guard) outside a
// cycle of a function no loop runs is the runtime's call (emit_c_cold.rs `far_guards`), and a proven array's map / filter /
// forEach / reduce in a block that is not hot calls the lib method through the IC instead of its inline copy (heat.rs
// `cold_arr_iter`); the same results, also for a receiver of another shape, holes, a callback that throws, and the same
// code in a loop (the copies and guards kept)
type St = { state: string; n: number; q: number[] };
function mk(): St {
  return { state: "writable", n: 0, q: [] };
}
const s = mk();
const t: any = { q: [9], n: 5, state: "x" };
function finish(o: St, why: string): string {
  o.state = "errored";
  o.n = o.n + 1;
  o.q.push(o.n);
  return o.state + ":" + why + ":" + o.n + ":" + o.q.length;
}
console.log(finish(s, "a"));
console.log(finish(t, "b"), t.q.join(","));
const lang: number[] = [1, 2, 3, , 5] as number[];
const m = lang.map((x) => x * 2);
console.log(m.length, 3 in m, m.join(","));
console.log([1, 2, 3, 4].filter((x) => x % 2 === 0).join(","), [1, 2, 3].reduce((a, x) => a + x, 10));
let acc = 0;
[4, 5].forEach((x, i) => (acc += x * i));
console.log(acc);
try {
  [1, 2].map((x) => {
    if (x === 2) throw new Error("cb " + x);
    return x;
  });
} catch (e) {
  console.log((e as Error).message);
}
let sum = 0;
for (let i = 0; i < 3; i++) {
  sum += [i, i + 1].map((x) => x + 1).reduce((a, x) => a + x, 0);
  s.n = s.n + i;
}
console.log(sum, s.n, finish(s, "c"));
