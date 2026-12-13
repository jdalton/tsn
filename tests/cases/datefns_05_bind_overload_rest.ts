function mk<T extends Date>(base: T | number | undefined, v: number | string): Date {
  if (typeof base === "number") return new Date(base + Number(v));
  return new Date(v);
}
function nd(ctx: number | undefined, ...ds: [number | string, number | string]): [Date, Date];
function nd(ctx: number | undefined, ...ds: Array<number | string>): Date[];
function nd(ctx: number | undefined, ...ds: Array<number | string>) {
  const norm = mk.bind(null, ctx);
  return ds.map(norm);
}
const [a, b] = nd(1000, 5, "7");
console.log(a.getTime(), b.getTime());
console.log(nd(undefined, 1, 2, 3).map((d) => d.getTime()).join(","));
