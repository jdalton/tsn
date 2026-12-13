// Reading a non-existent key in Record<string, unknown>: the value type is unknown, and what is read is undefined (not a "missing key" error)
type Obj = Record<string, unknown>;
const isPresent = (v: unknown) => v !== undefined && v !== null;
const parse = ({ r, g, a = 1 }: Obj): string => (isPresent(r) && isPresent(g) ? "rgb " + Number(r) + " " + Number(g) + " " + Number(a) : "none");
interface Hsl { h: number; s: number }
const hsl: Hsl = { h: 1, s: 2 };
console.log(parse({ r: 3, g: 4 }));
console.log(parse(hsl as unknown as Obj));
const o: Obj = { x: 1 };
console.log(o["y"], o.y === undefined, typeof o.z);
