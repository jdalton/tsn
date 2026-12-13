// openai client.ts:1484: `promise.withResponse = async () => …` inside responsePromise<Rsp> on an erased generic class (APIPromise_e):
// the override is recorded by the class declaration, the closure's promise is adapted to the erased slot, and read back as the
// caller's instance's type (a view of a view of the same promise).
class Req<T> {
  value: T;
  constructor(value: T) { this.value = value; }
  async withResponse(): Promise<{ data: T; status: number; id: string | null }> {
    return { data: this.value, status: 0, id: null };
  }
}
function make<T>(x: T, status: number): Req<T> {
  const r = new Req<T>(x);
  r.withResponse = async () => {
    const data = await Promise.resolve(x);
    return { data, status, id: status > 200 ? "late" : null };
  };
  return r;
}
async function show(r: Req<unknown>): Promise<void> {
  const w = await r.withResponse();
  console.log(JSON.stringify(w.data), w.status, w.id);
}
async function main(): Promise<void> {
  const all: Req<unknown>[] = [make("text", 200), make({ n: 1 }, 201), new Req(5)];
  for (const r of all) await show(r);
  const s = await make("only", 202).withResponse();
  console.log(s.data.toUpperCase(), s.status, s.id);
}
main();
