type DateArg = Date | number | string;
function diff(a: DateArg, b: DateArg): number {
  const x: unknown = a;
  const y: unknown = typeof b === "string" ? new Date(b) : b;
  return +(x as any) - +(y as any);
}
const ds: Array<DateArg> = [new Date(5000), 7, "1970-01-01T00:00:01.000Z"];
const found = ds.find((d) => typeof d === "object");
console.log(typeof found, diff(new Date(9000), new Date(1000)), diff(new Date(3), 1));
console.log(ds.find((d) => d === "nope") === undefined);
