// ...rest in destructuring (pi's schema/builders.ts obj())
type Ann = { title?: string; description?: string; open?: boolean; deprecated?: boolean };
function obj(props: string[], options: Ann = {}) {
  const { open, ...annotations } = options;
  const out = {
    type: "object",
    props: props.join(","),
    ...(open === true ? {} : { additionalProperties: false }),
    ...annotations,
  };
  return out;
}
const a = obj(["x", "y"], { title: "T", open: true });
console.log(a.type, a.props, a.additionalProperties, a.title, a.description);
const b = obj(["z"], { description: "D", deprecated: true });
console.log(b.additionalProperties, b.description, b.deprecated, b.title);
// The rest object is new: modifying it does not affect the original
const src = { k: 1, m: "m", n: [1, 2] };
const { k, ...rest } = src;
rest.m = "changed";
rest.n.push(3); // The array in the field is the same one
console.log(k, src.m, rest.m, src.n.length, rest.n.length);
// Array
const nums = [10, 20, 30];
const [first, ...others] = nums;
others.push(40);
console.log(first, others.join(","));
// Dictionary
const dict: Record<string, number> = { a: 1, b: 2, c: 3 };
const { b: bb, ...others2 } = dict;
console.log(bb, Object.keys(others2).join(","), others2["c"]);
function f({ x, ...more }: { x: number; y: number; z?: string }) {
  return `${x} ${more.y} ${more.z}`;
}
console.log(f({ x: 1, y: 2 }), f({ x: 3, y: 4, z: "zz" }));
