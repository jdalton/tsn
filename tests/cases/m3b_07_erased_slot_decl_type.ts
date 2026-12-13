// openai client.ts:1484 (second half): the erased family APIPromise / PagePromise<PageClass extends AbstractPage>. The method-override
// slot on the erased base copy must be typed by the base's own declaration (data: unknown), not by an assignment site seen with the
// subclass's constrained type argument (data: AbstractPage), or every other instantiation's closure cannot be stored in it.
class Page {
  items: string[];
  constructor(items: string[]) { this.items = items; }
}
class Req<T> {
  value: T;
  constructor(value: T) { this.value = value; }
  async withResponse(): Promise<{ data: T; status: number }> {
    return { data: this.value, status: 0 };
  }
}
class PagedReq<P extends Page> extends Req<P> {
  first(): string { return this.value.items[0] ?? "-"; }
}
function make<T>(x: T, status: number): Req<T> {
  const r = new Req<T>(x);
  r.withResponse = async () => {
    const data = await Promise.resolve(x);
    return { data, status };
  };
  return r;
}
function list<P extends Page>(p: P): PagedReq<P> {
  const r = new PagedReq<P>(p);
  r.withResponse = async () => ({ data: p, status: 206 });
  return r;
}
async function main(): Promise<void> {
  const a = await make({ id: "x", deleted: true }, 200).withResponse();
  console.log(a.data.id, a.data.deleted, a.status);
  const b = await make(7, 201).withResponse();
  console.log(b.data + 1, b.status);
  const l = list(new Page(["p1", "p2"]));
  const c = await l.withResponse();
  console.log(c.data.items.join(","), c.status, l.first());
  const all: Req<unknown>[] = [make("s", 202), l];
  for (const r of all) {
    const w = await r.withResponse();
    console.log(JSON.stringify(w.data), w.status);
  }
}
main();
