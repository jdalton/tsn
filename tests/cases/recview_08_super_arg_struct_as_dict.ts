// (was tests/cases-reject/m2f_r03, a runtime-unsupported case.) A written struct handed through `super(…)` to the parent's dictionary
// parameter, which the parent keeps: now a dictionary view of the struct (src/codegen/recview.rs), output as Node's.
type Flags = {
  a?: boolean;
  b?: boolean;
};
class Holder {
  values: Partial<Record<string, boolean>>;
  constructor(values: Partial<Record<string, boolean>>) {
    this.values = values;
  }
}
class FlagHolder extends Holder {
  extra = 1;
  constructor(f: Flags) {
    super(f);
  }
}
const f: Flags = { a: true };
f.b = false;
console.log("before");
try {
  const h = new FlagHolder(f);
  console.log(JSON.stringify(h.values), h.extra);
} catch (e) {
  console.log((e as Error).name);
}
f.a = false;
console.log("after");
