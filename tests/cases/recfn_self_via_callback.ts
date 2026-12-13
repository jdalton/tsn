// A function type that contains itself only through function types (pi-telemetry's TypedSpanStarter: an intersection of
// per-name generic signatures whose callback receives the starter again). The inner occurrence is held as a dynamic value.
type Names = "x" | "y";
interface Span<N extends Names> { name: N; depth: number }
type ForName<N extends Names> = <R>(name: N, attrs: { n: number }, cb: (span: Span<N>, child: Starter) => R | Promise<R>) => Promise<R>;
type UnionToIntersection<U> = (U extends unknown ? (v: U) => void : never) extends (v: infer I) => void ? I : never;
type Starter = UnionToIntersection<{ [N in Names]: ForName<N> }[Names]>;

function make(depth: number): Starter {
  const s = async (name: Names, attrs: { n: number }, cb: (span: Span<Names>, child: Starter) => unknown): Promise<unknown> => {
    console.log("start", name, attrs.n, depth);
    const r = await cb({ name, depth }, make(depth + 1));
    console.log("end", name, depth);
    return r;
  };
  return s as Starter;
}

type Rec = (n: number, again: Rec) => number;
const fact: Rec = (n, again) => (n <= 1 ? 1 : n * again(n - 1, again));

async function main(): Promise<void> {
  const start = make(0);
  const out = await start("x", { n: 1 }, async (span, child) => {
    console.log("in", span.name, span.depth);
    const inner = await child("y", { n: 2 }, (s2, child2) => {
      void child2;
      return `${s2.name}@${s2.depth}`;
    });
    return inner + "!";
  });
  console.log(out);
  const n = await start("y", { n: 3 }, () => 42);
  console.log(n + 1);
  console.log(fact(5, fact));
}
void main();
