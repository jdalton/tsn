// expect-error: not supported yet: a Proxy get trap whose result is not `instance[prop]`
// A trap that computes its result from the property name in another way is not specialised yet.
class Cell {
  value = 1;
  other = 2;
}
const real = new Cell();
const cell: Cell = new Proxy({} as Cell, {
  get(_t, prop) {
    if (prop === "other") return 42;
    return (real as unknown as Record<string | symbol, unknown>)[prop];
  },
});
console.log(cell.value, cell.other);
