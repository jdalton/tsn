// A struct typed by a mapped type (Required<Opts>) is built by a literal of spreads in another order than Opts declares;
// copies of it are spread into an `any` destination whose keys are enumerated. The key order must be Node's (the literal's).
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
    for (let k = 0; k < 10; k++) t += sortFn({ score: k % 3, idx: k, item: 1 }, { score: 1, idx: 5, item: 2 });
    return t;
  }
  desc(): string { return show({ ...this.options, extra: 1 }); }
}
const c = new C<{ x: number }>({ a: 2 });
console.log(c.run(), Config.a, c.desc(), show({ ...Config, a: 7 }));
const d = new C<number>({ tokenize: /x/, a: 3 });
console.log(d.desc(), JSON.stringify({ ...d.options, sortFn: 1, getFn: 2, tokenize: 3 }));
const partial: Opts<number> = { keys: ["q"], a: 9 };
const p2: Opts<number> = { a: 5 };
console.log(show({ ...p2, ...partial }), show({ ...partial, ...p2 }));
console.log(new C<string>().desc(), new C<string>({ sortFn: (x, y) => y.score - x.score }).run());
