// Shape-only (no tsconfig.json: not a compare workload). The fuse.js options pattern: a `Required<Options>` (a mapped type:
// its key order is only tentative) built by a literal of spreads written in another order than Options declares, copied by
// `{ ...Config, ...options }` (a self-spread generated before Config's literal settles the order; options' keys are all placed
// already) and spread into an `any` whose keys are enumerated. The options stay a struct (codegen/spreadorder.rs), so the
// typed sortFn is called through a static adapter, not through a dictionary and dynamic argument boxing.
type Arg = { idx: number; item: any; score: number; matches?: any };
interface Opts<T> { a?: number; sortFn?: (x: Arg, y: Arg) => number; getFn?: (o: T, p: string) => string; keys?: Array<string | string[]>; tokenize?: RegExp | ((s: string) => string[]) }
const Basic = { keys: [] as any[], a: 1, sortFn: (x: { score: number; idx: number }, y: { score: number; idx: number }): number => x.score - y.score || x.idx - y.idx };
const More = { tokenize: undefined as Opts<any>['tokenize'], getFn: ((o: any, p: string) => "x" + p) as any };
const Config: Required<Opts<any>> = Object.freeze({ ...Basic, ...More }) as Required<Opts<any>>;
function show(o: any): string { return Object.keys(o).join(",") + " a=" + o.a; }
class C<T> {
  options: Required<Opts<T>>;
  constructor(o?: Opts<T>) { this.options = { ...Config, ...o } as Required<Opts<T>>; }
  run(): number {
    const { sortFn } = this.options;
    let t = 0;
    for (let k = 0; k < 1000; k++) t += sortFn({ score: k % 3, idx: k, item: 1 }, { score: 1, idx: 5, item: 2 });
    return t;
  }
  desc(): string { return show({ ...this.options, extra: 1 }); }
}
const c = new C<{ x: number }>({ a: 2 });
console.log(c.run(), c.desc(), show({ ...Config, a: 7 }));
