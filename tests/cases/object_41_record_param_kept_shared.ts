// Originally a reject case (object_r01): after w-pi2 merged into master, a fixed-size object passed to a retained dictionary parameter is stored as a dictionary from creation (the same copy), matching Node
// The callee stores the dictionary parameter: afterwards mutating the original object must be reflected in the stored copy
const kept: Record<string, any>[] = [];
function keep(o: Record<string, any>): void {
  kept.push(o);
}
type P = { a: number };
const p: P = { a: 1 };
keep(p);
p.a = 2;
console.log(kept[0].a);
