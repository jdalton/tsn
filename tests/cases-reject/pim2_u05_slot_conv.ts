// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// 退出码：1
// A method-table slot whose implementation cannot be converted to the slot's canonical representation (the openai SDK's pagination:
// `class EnvironmentInfosPage extends CursorPage<EnvironmentInfo>` used as another CursorPage instance erases the family, and
// getPaginatedItems() returns the Item[] field where the slot of AbstractPage returns dynamic values; a shared array cannot be copied).
// In the body-level mode that slot stops with TsnUnsupportedError when called (src/codegen/slotunsup.rs); the rest of the program runs.
// TSN_STRICT_UNSUPPORTED=1 refuses it at compile time.
abstract class AbstractPage<Item> {
  abstract getPaginatedItems(): Item[];
  count(): number { return this.getPaginatedItems().length; }
}
class CursorPage<Item extends { id?: string | null }> extends AbstractPage<Item> {
  data: Array<Item>;
  constructor(data: Item[]) { super(); this.data = data; }
  getPaginatedItems(): Item[] { return this.data ?? []; }
}
interface Info { id: string; name: string }
class InfoPage extends CursorPage<Info> { object: "list" = "list"; }
const page = new InfoPage([{ id: "a", name: "A" }]);
console.log(page.data.length, page.object);
const asLoose: CursorPage<{ id?: string | null }> = page;
console.log("before");
console.log(asLoose.count());
console.log("not reached");
