// A Map's key can be undefined (valibot's global message table: stored as undefined when the language isn't given)
let store: Map<string | undefined, string>;
function setMsg(message: string, lang?: string): void {
  if (!store) store = new Map();
  store.set(lang, message);
}
function getMsg(lang?: string): string | undefined {
  return store?.get(lang);
}
console.log(getMsg("en"), getMsg());
setMsg("default");
setMsg("english", "en");
setMsg("deutsch", "de");
console.log(getMsg("en"), getMsg(), getMsg("de"), getMsg("fr"));
function dump(): void {
  store.delete(undefined);
  console.log(getMsg(), store.size, store.has("en"), store.has(undefined));
  for (const [k, v] of store) console.log(k, v);
}
dump();
const nums = new Map<number | undefined, string>([[1, "one"], [undefined, "none"]]);
console.log(nums.get(1), nums.get(undefined), nums.size);
for (const k of nums.keys()) console.log(k);
