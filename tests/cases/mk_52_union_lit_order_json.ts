// The same object type in a union, with literals in several places each having different field orders (top-level, inside functions): JSON outputs in each object's own order
type Shape = { kind: "circle"; r: number } | { kind: "rect"; w: number; h: number };
const shapes: Shape[] = [{ kind: "circle", r: 1 }, { h: 3, kind: "rect", w: 2 }, { kind: "rect", w: 5, h: 6 }];
function mk(i: number): Shape { return i % 2 ? { w: i, h: i + 1, kind: "rect" } : { r: i, kind: "circle" }; }
for (let i = 0; i < 4; i++) shapes.push(mk(i));
console.log(JSON.stringify(shapes));
