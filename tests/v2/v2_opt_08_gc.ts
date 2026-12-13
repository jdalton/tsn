// specialized code under a moving collector (tools/v2-try.sh also runs it with TSN2_GC_STRESS): pushes that grow arrays of
// young objects, slot stores of young objects into old ones, scalar-replaced fields holding objects across allocations,
// direct calls taking and returning objects
function mk(i: number) {
  return { id: i, tag: "n" + i };
}
function pick(a: { id: number; tag: string }, b: { id: number; tag: string }) {
  const junk = [a.id, b.id, a.tag + b.tag];
  return junk.length > 2 && a.id > b.id ? a : b;
}

const list: { id: number; tag: string }[] = [];
for (let i = 0; i < 300; i++) list.push(mk(i)); // grows several times, each element allocated just before

const holder = { cur: mk(-1), n: 0 };
for (let i = 0; i < 200; i++) {
  const waste = [i, i + 1, "w" + i];
  holder.cur = mk(i + waste.length); // young object into an object that was promoted long ago
  holder.n = holder.n + 1;
}
console.log(holder.cur.id, holder.cur.tag, holder.n);

let sum = 0;
for (let i = 0; i < 100; i++) {
  const box = { inner: mk(i), k: i }; // scalar-replaced: box.inner lives in a local
  const tmp = [mk(i + 1), mk(i + 2)];
  sum += box.inner.id + box.k + tmp.length;
}
console.log(sum);

let best = list[0];
for (let i = 1; i < list.length; i++) best = pick(list[i], best);
console.log(best.id, best.tag, list.length, list[299].tag);
