// An optional field `i` of an object type is absent in some literals; a class elsewhere assigns its own field `i`
// after construction. That class write cannot change the key order of the plain objects, so JSON output must work.
// (fuse.js FuseIndex records { v, i?, n } regressed when lib/classes/stream.ts gained ArrayPull.i++.)
type Rec = { v: string; i?: number; n: number };

class Counter {
  i: number = 0;
  bump(): number { return this.i++; }
}

function make(v: string, idx: number, withI: boolean): Rec {
  if (withI) return { v, i: idx, n: v.length };
  return { v, n: v.length };
}

const c = new Counter();
const recs: Rec[] = [];
for (const w of ["apple", "kiwi", "banana"]) recs.push(make(w, c.bump(), w.length > 4));
console.log(JSON.stringify(recs));
console.log(c.i);
