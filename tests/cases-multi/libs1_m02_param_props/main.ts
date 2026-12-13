// Parameter properties (constructor(private x: T)): Node's strip-types does not recognize them; the reference output runs with tsx (expected.txt)
class Point {
  tag = "pt";
  constructor(public x: number, private readonly y: number = 10) {}
  sum(): number { return this.x + this.y; }
}
class PathError extends TypeError {
  constructor(message: string, public readonly originalPath: string | undefined) {
    super(message + (originalPath ? `: ${originalPath}` : ""));
  }
}
class Match<I> {
  constructor(private input: I, private state: { matched: boolean; value: string }) {}
  with(v: I, out: string): Match<I> {
    if (this.state.matched || v !== this.input) return this;
    return new Match(this.input, { matched: true, value: out });
  }
  otherwise(d: string): string { return this.state.matched ? this.state.value : d; }
}
const p = new Point(1);
const q = new Point(2, 3);
p.x += 5;
console.log(p.sum(), q.sum(), JSON.stringify(p), JSON.stringify(q));
try {
  throw new PathError("Unexpected end", "/a/:b");
} catch (e) {
  if (e instanceof PathError) console.log(e.message, e.originalPath);
}
console.log(new Match(2, { matched: false, value: "" }).with(1, "one").with(2, "two").otherwise("none"));
