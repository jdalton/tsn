// 期望运行时报错：copying the symbol-keyed property sym_SEL into a dictionary (string keys only) is not supported yet
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// 退出码：1
// Object.assign of a struct whose symbol-keyed property holds a value into a dictionary: JS copies the symbol key; tsn stops where the
// copy runs instead of dropping it (src/codegen/symdict.rs).
const SEL = Symbol("sel");
type Opts = { name: string; [SEL]?: boolean };
function merge(into: Record<string, unknown>, o: Opts): Record<string, unknown> {
  return Object.assign(into, o);
}
const d: Record<string, unknown> = { x: 1 };
console.log(Object.keys(merge(d, { name: "a" })).join(","));
console.log("before");
merge(d, { name: "b", [SEL]: false });
console.log("not reached");
