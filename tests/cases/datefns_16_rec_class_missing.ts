// Class instances placed in a dictionary, reading a missing key and checking presence (date-fns parse's parsers[firstCharacter])
class Foo {
  n: number;
  constructor(n: number) { this.n = n; }
  show() { return "foo" + this.n; }
}
const table: Record<string, Foo> = { a: new Foo(1), b: new Foo(2) };
function look(keys: string[]) {
  for (const k of keys) {
    const f = table[k];
    if (f) {
      console.log(k, f.show());
    } else {
      console.log(k, "none");
    }
  }
}
look(["a", "-", "b", "zz"]);
