// Two object types with the same field names, one with a plain boolean and one with an optional boolean:
// the bits agree but the C layout does not (plain booleans are placed last), so a pointer to one must not be
// read as the other. The objects are written through both types, so they are shared, not copied.
interface Full {
  a: string;
  flag: boolean;
  z: number;
}
interface Loose {
  a: string;
  flag?: boolean;
  z: number;
}
function make(i: number): Full {
  return { a: "x" + i, flag: i % 2 === 0, z: i * 7 };
}
const f = make(2);
const l: Loose = f;
l.z = 3;
f.a = "changed";
console.log(f.z, l.flag, l.a, f.flag, l.z);
const xs: Loose[] = [make(1), f];
for (const x of xs) console.log(x.a, x.flag, x.z);
