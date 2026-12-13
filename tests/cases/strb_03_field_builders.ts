// String builders that live in fields and captured variables (recorded in the runtime's shared table), fed by helper functions
// that return freshly built strings: the stream of fresh buffers must not evict the long builder's record (with a direct-mapped
// table it was evicted about once per 1024 rows and copied whole: quadratic, many GB for this loop).
function cell(i: number): string {
  let s = "<td class='c'>";
  s += i * 3;
  s += "</td>";
  return s;
}
class Renderer {
  buffer = "";
  row(i: number) {
    this.buffer += "<tr>" + cell(i) + cell(i + 1) + "</tr>\n";
  }
}
const r = new Renderer();
for (let i = 0; i < 600000; i++) r.row(i);
console.log("field", r.buffer.length, r.buffer.slice(0, 44), r.buffer.slice(-20));

// A captured accumulator appended from a closure.
function collect(n: number): string {
  let acc = "";
  const emit = (x: string) => { acc += x; };
  for (let i = 0; i < n; i++) emit(cell(i));
  return acc;
}
const c = collect(600000);
console.log("closure", c.length, c.slice(-21));

// Old values of a field builder stay intact.
const keep = new Renderer();
keep.row(1);
const first = keep.buffer;
keep.row(2);
const second = keep.buffer;
keep.buffer = first;
keep.row(3);
console.log("keep", first.length, second.slice(-30), keep.buffer.slice(-30));
