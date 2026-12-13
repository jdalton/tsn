// tsn-build-env: TSN_DEV=1
// tsn dev (one conservative pass, every object type by pointer): a conditional options argument of a built-in constructor
// (`c ? undefined : { type }`) is built by the parameter's type, so it is passed as it is (no field-by-field copy)
class MyFile extends Blob {
  name: string;
  constructor(parts: string[], name: string, options?: { type?: string }) {
    super(parts, options === undefined ? undefined : { type: options.type });
    this.name = name;
  }
}
const k = { type: "k" };
const seen = new Set<{ type: string }>([k]);
console.log(seen.has(k), seen.has({ type: "k" }));
const a = new MyFile(["ab", "c"], "a.txt", { type: "text/plain" });
console.log(a.name, a.size, a.type);
const b = new MyFile(["xyz"], "b.bin");
console.log(b.name, b.size, JSON.stringify(b.type));
