// expect-error: error[TSN2036]: not supported yet: Object.defineProperty makes name of an Error subclass read-only, while elsewhere the program writes a property named name (Node throws TypeError when writing a read-only property)
// In Node, writing a read-only property throws TypeError; if tsn's fields wrote it anyway it would silently miscompile, so it's explicitly rejected
class DecodeError extends Error {
  constructor(m: string) {
    super(m);
    Object.defineProperty(this, "name", { configurable: true, enumerable: false, value: "DecodeError" });
  }
}
const e = new DecodeError("x");
try {
  e.name = "Other";
} catch (err) {
  console.log("TypeError");
}
console.log(e.name);
