// openai client.ts responsePromise: `promise.withResponse = async () => { …; return { data, response, request_id } }` replaces an
// instance's method whose declared result is a wider object type than the literal's inferred one (`data: T` of an erased generic
// class vs `data: Rsp` here). The literal is fresh, so the async function is built returning the method's representation.
type Wide = { data: unknown; status: number; id: string | null };
class Req {
  value: unknown;
  constructor(value: unknown) { this.value = value; }
  async withResponse(): Promise<Wide> {
    return { data: this.value, status: 0, id: null };
  }
}
function make<T>(x: T, status: number): Req {
  const r = new Req(x);
  r.withResponse = async () => {
    const data = await Promise.resolve(x);
    return { data, status, id: status > 200 ? "late" : null };
  };
  return r;
}
async function main(): Promise<void> {
  const a = await make("text", 200).withResponse();
  console.log(a.data, a.status, a.id);
  const b = await make({ n: 1 }, 201).withResponse();
  console.log(JSON.stringify(b.data), b.status, b.id);
  const c = await new Req(5).withResponse();
  console.log(c.data, c.status, c.id);
}
main();
