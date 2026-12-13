// Subclassing a built-in class, with super's argument being c ? undefined : { ... } (valibot's File extends Blob)
class MyFile extends Blob {
  name: string;
  constructor(parts: string[], name: string, options?: { type?: string }) {
    super(parts, options === undefined ? undefined : { type: options.type });
    this.name = name;
  }
}
const a = new MyFile(["ab", "c"], "a.txt", { type: "text/plain" });
console.log(a.name, a.size, a.type);
const b = new MyFile(["xyz"], "b.bin");
console.log(b.name, b.size, JSON.stringify(b.type));
console.log(a instanceof Blob, b instanceof MyFile);
// A replacement callback given directly as a built-in function
console.log("a b\tc".replace(/[\t ]/g, encodeURIComponent));
