// expect-error: the program uses a value of this class in a way a Proxy cannot be compiled for yet (argument of a built-in function
// JSON.stringify sees the proxy as a whole (its target's own keys: "{}" in Node), which the forwarding representation cannot reproduce.
class Cell {
  value = 1;
}
const real = new Cell();
const cell: Cell = new Proxy({} as Cell, {
  get(_t, prop) {
    return (real as unknown as Record<string | symbol, unknown>)[prop];
  },
});
console.log(cell.value, JSON.stringify(cell));
