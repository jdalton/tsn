// 期望运行时报错：TsnUnsupportedError
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// A class whose parent is not a class of this program (here an ambient `declare class`; in pi: `class PiAnthropic extends
// Anthropic` of a types-only package) is dropped at registration; the body statements constructing it throw where they run
// (src/codegen/dropcls.rs). The rest of the program runs.
declare class Ext {
  constructor(o: { k: string });
  hi(): string;
}
class Sub extends Ext {
  extra = 1;
  hello(): string {
    return "sub " + this.hi();
  }
}
function make(useExt: boolean): string {
  if (useExt) {
    const s = new Sub({ k: "x" });
    return s.hello();
  }
  return "plain";
}
console.log(make(false));
try {
  console.log(make(true));
} catch (e) {
  console.log((e as Error).name, (e as Error).message.endsWith("(main.ts:18)"));
}
