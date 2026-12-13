// An overload signature that lands on an implementation body with a ...rest tuple (valibot's pipe(schema, item1) -> pipe(...pipe: [TSchema, ...TItems])): arguments are packed into an array; the ...R segment in the tuple is R's elements
interface Item { kind: string; n: number }
function pipe<A extends Item>(a: A): A[];
function pipe<A extends Item, B extends Item>(a: A, b: B): (A | B)[];
function pipe<A extends Item, B extends Item, C extends Item>(a: A, b: B, c: C): (A | B | C)[];
function pipe<A extends Item, R extends Item[]>(...p: [A, ...R]): Item[] {
  const out: Item[] = [];
  for (const x of p) out.push({ kind: x.kind + "!", n: x.n + p[0].n });
  return out;
}
function mk(k: string, n: number): Item { console.log("mk", k); return { kind: k, n }; }
console.log(JSON.stringify(pipe(mk("a", 1))));
console.log(JSON.stringify(pipe(mk("a", 1), mk("b", 2), mk("c", 3))));
