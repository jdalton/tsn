// 期望运行时报错：copying the symbol-keyed property sym_SEL into a dictionary (string keys only) is not supported yet
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// 退出码：1
// A struct whose symbol-keyed property holds a value, spread into a dictionary (openai's `{ ...options }` of InternalClientOptions with
// `[inheritedDataResidencySelection]`): JS copies the symbol key, a tsn dictionary holds string keys only, so the copy stops where it
// runs instead of dropping the key (src/codegen/symdict.rs). The same spread without the symbol key set copies normally.
const SEL = Symbol("sel");
type Opts = { name: string; n?: number; [SEL]?: boolean };
function copy(o: Opts): Record<string, unknown> {
  return { ...o };
}
const plain: Opts = { name: "a", n: 1 };
const d1 = copy(plain);
console.log(Object.keys(d1).join(","), d1.name);
const marked: Opts = { name: "b", [SEL]: true };
console.log("before");
const d2 = copy(marked);
console.log("not reached", Object.keys(d2).length);
