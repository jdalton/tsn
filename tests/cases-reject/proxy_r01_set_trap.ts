// expect-error: not supported yet: Proxy trap `set`
// Only a forwarding get trap is compiled; any other trap is reported, not ignored.
class Cell {
  value = 1;
}
let real = new Cell();
const cell: Cell = new Proxy({} as Cell, {
  get(_t, prop) {
    return (real as unknown as Record<string | symbol, unknown>)[prop];
  },
  set(_t, prop, v) {
    (real as unknown as Record<string | symbol, unknown>)[prop] = v;
    return true;
  },
});
cell.value = 2;
console.log(cell.value, real.value);
