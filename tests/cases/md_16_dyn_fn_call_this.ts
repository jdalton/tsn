// f.call(thisArg, …) where f is read from a dynamic value (micromark's initialize/text.ts atBreak:
// `item.previous.call(self, self.previous)`, where `item` comes from a `Construct | Construct[]` record entry).
interface Ctx { name: string; previous: number | null }
interface Construct { name: string; previous?: ((this: Ctx, code: number | null) => boolean) | undefined }
function previousSpace(this: Ctx, code: number | null): boolean { return code === 32 && this.name === "ctx"; }
type Rec = Record<string, Construct | Construct[] | undefined>;
const rec: Rec = { "42": [{ name: "a", previous: previousSpace }, { name: "b" }], "95": { name: "c", previous: previousSpace } };
const self: Ctx = { name: "ctx", previous: 32 };
for (const key of ["42", "95", "7"]) {
  const list: any = rec[key];
  if (!list) { console.log(key, "none"); continue; }
  const items: any[] = Array.isArray(list) ? [...list] : [list];
  for (const item of items) console.log(key, item.name, !item.previous || item.previous.call(self, self.previous));
}
