// An `async function*` (and a class with an async generator method) held in a dynamic value (pi's virtual-modules.ts holds whole
// module namespaces as unknown): was TSN2011 "conversion between async generator objects …, or between one and another value". The
// function goes into the dynamic value; typed calls work; a call through the dynamic value returns a view of the generator
// (codegen/agendyn.rs, cases/m3c_28).
async function* lines(n: number): AsyncGenerator<string> { for (let i = 0; i < n; i++) yield `l${i}`; }
class Src {
  n: number;
  constructor(n: number) { this.n = n; }
  async *chunks(): AsyncGenerator<Uint8Array> { for (let i = 0; i < this.n; i++) yield new Uint8Array([i, i + 1]); }
}
const holder: Record<string, unknown> = { lines, Src, label: "x" };
async function main(): Promise<void> {
  console.log(Object.keys(holder).join(","), typeof holder.lines, typeof holder.Src);
  for await (const l of lines(3)) console.log(l);
  for await (const c of new Src(2).chunks()) console.log(c.join("-"));
  console.log(holder.lines === holder.lines);
}
main();
