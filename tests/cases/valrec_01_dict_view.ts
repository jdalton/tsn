// A small object stored by value handed to a dictionary destination that only reads it: still make a copy as before (no one in the whole program writes this dictionary).
function total(d: Record<string, number>): number {
  let s = 0;
  for (const k of Object.keys(d)) s += d[k];
  return s;
}
const keep = { a: 1, b: 2 };
const r: Record<string, number> = keep;
console.log(total(r), total(keep), keep.a, r.a, Object.keys(r).join(","));
// What is written is a different kind of dictionary (values are strings): unrelated.
const names: Record<string, string> = {};
names.x = "ex";
names["y"] = "why";
delete names.x;
console.log(Object.keys(names).join(","), names.y);
// An object just created is handed directly to the dictionary destination, then written through the dictionary: there is no original, so proceed as usual.
function withExtra(d: Record<string, boolean>): string {
  d.extra = true;
  return Object.keys(d).join(",") + ":" + d.on;
}
console.log(withExtra({ on: false, off: true }));
