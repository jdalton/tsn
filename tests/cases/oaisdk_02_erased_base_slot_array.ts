// openai SDK core/pagination.ts: `abstract class AbstractPage<Item>` declares `abstract getPaginatedItems(): Item[]`, the generic
// subclass `CursorPage<Item extends { id?: string | null }>` implements it, and the SDK views pages through other instances.
// Was cases-reject/oaisdk_u01 (a call through the erased base's slot stopped with TsnUnsupportedError, src/codegen/slotunsup.rs);
// after merging w-piai with master the whole program, including that call, compiles and matches Node (array identity kept).
interface Info { id?: string | null; name: string }

abstract class AbstractPage<Item> {
  protected body: unknown;
  constructor(body: unknown) { this.body = body; }
  abstract getPaginatedItems(): Item[];
  hasNextPage(): boolean {
    const items = this.getPaginatedItems();
    return items.length > 0;
  }
}

class CursorPage<Item extends { id?: string | null }> extends AbstractPage<Item> {
  data: Array<Item>;
  constructor(body: { data: Item[] }) {
    super(body);
    this.data = body.data || [];
  }
  getPaginatedItems(): Item[] { return this.data ?? []; }
  lastId(): string | null | undefined { const d = this.getPaginatedItems(); return d[d.length - 1]?.id; }
}

function getList<Item, P extends AbstractPage<Item>>(Page: new (body: any) => P, body: any): P {
  return new Page(body);
}

const p = getList(CursorPage<Info>, { data: [{ id: "a", name: "x" }, { id: "b", name: "y" }] });
console.log(p.lastId(), p.getPaginatedItems().length);
p.getPaginatedItems().push({ id: "c", name: "z" });
console.log(p.data.length, p.lastId(), p.getPaginatedItems() === p.data);
const anyCursor: CursorPage<{ id?: string | null }> = p;
console.log(anyCursor.lastId());
const pages: AbstractPage<unknown>[] = [p];
console.log(pages.length);
console.log(pages[0].hasNextPage());
console.log("not reached");
