// A struct used as a Record<string, V> is a dictionary view of it: writes through the struct show in the dictionary and
// writes through the dictionary show in the struct (src/codegen/recview.rs). Before, the dictionary was a copy (val_to_rec /
// obj_to_rec) that was only taken when the census proved neither side is written.
type Pt = { x: number; y: number };
function bump(d: Record<string, number>, k: string): void {
  d[k] = d[k] + 10;
}
function sum(d: Record<string, number>): number {
  let s = 0;
  for (const k in d) s += d[k];
  return s;
}
const p: Pt = { x: 1, y: 2 };
const d: Record<string, number> = p;
p.x = 5; // struct write, seen by the dictionary
console.log(d.x, d["y"], sum(d));
d.y = 7; // dictionary write, seen by the struct
console.log(p.y, Object.keys(d).join(","), Object.values(d).join(","));
bump(p, "x");
console.log(p.x, d.x);
d.x += 1;
d["y"]++;
console.log(p.x, p.y, JSON.stringify(d), JSON.stringify(p));
// keys outside the struct: kept by the view, after the fields, in insertion order
d.z = 3;
d.w = 4;
console.log(Object.keys(d).join(","), Object.entries(d).map(([k, v]) => k + "=" + v).join(" "), sum(d), "z" in d, "q" in d);
delete d.z;
console.log(Object.keys(d).join(","), d.z === undefined, JSON.stringify(d));
