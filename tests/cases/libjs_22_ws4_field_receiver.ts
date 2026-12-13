// WS4 part 2: an array field read through `this` in a subclass takes the lib/js built-ins unless a base class declares the same
// field (redeclared fields are stored in the base's representation); a base with a computed member name counts as declaring it.
class Base {
  tags: string[] = ["b"];
  ["size"](): number { return this.tags.length; }
}
class Child extends Base {
  args: string[] = ["x", "y", "z"];
  tail(): string[] { return this.args.slice(1); }
  all(): string { return this.tags.concat(this.args).join("+"); }
}
const c = new Child();
console.log(c.tail().join(","), c.all());
