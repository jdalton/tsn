// expect-error: error[TSN2011]: conversion between two object types with different fields or storage is not supported yet ({tag: s, x: n} → {tag: s, x: d})
// The last read of a local object literal is not "fresh" when an earlier reference handed the object out (`kept.push(o)`):
// a copy into Q's representation would leave kept[0] behind (Node prints "changed changed true"). Formerly copied silently
// (codegen/lastuse.rs did not look at the earlier references); now codegen/facts_fresh.rs last_use_fresh_local refuses, and the
// conversion is reported as not supported.
interface P { x: number; tag: string }
interface Q { x: number | string; tag: string }
const kept: P[] = [];
function make(): Q {
  const o: P = { x: 1, tag: "a" };
  kept.push(o);
  const q: Q = o;
  q.x = "changed";
  return q;
}
const q = make();
console.log(q.x, kept[0].x, kept[0] === (q as unknown));
