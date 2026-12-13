// expect-error: error[TSN2014]: objects with methods are not supported yet: { base: number; add(x: number): number; }
const Top = {
  base: 10,
  add(x: number): number {
    return this.base + x;
  },
};
const other = { base: 1, add: Top.add };
console.log(other.add(5));
