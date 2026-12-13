// The shape of date-fns buildMatchFn: a generic factory returns a closure per value kind; options is "written fields & Record<string, unknown>";
// `width && patterns[width]`; Array.isArray splits into an array / dictionary branch; findIndex<Item>'s Item is resolved to any.
type Width = "narrow" | "wide";
type Day = 0 | 1 | 2;
type Period = "am" | "pm";
type Unit = Day | Period;
type Pattern<V extends Unit> = V extends Period ? Record<Period, RegExp> : readonly [RegExp, RegExp, RegExp];
interface Opts<R> {
  width?: Width;
  valueCallback?: (v: string) => R;
}
type MatchFn<R, Extra = Record<string, unknown>> = (s: string, options?: Opts<R> & Extra) => { value: R; rest: string } | null;

interface Args<V extends Unit> {
  match: { [W in Width]?: RegExp };
  parse: { [W in Width]?: Pattern<V> };
}

function findIndex<Item>(array: Item[], pred: (item: Item) => boolean): number | undefined {
  for (let k = 0; k < array.length; k++) {
    if (pred(array[k])) return k;
  }
  return undefined;
}
function findKey<Value, Obj extends { [key in string | number]: Value }>(object: Obj, pred: (v: Value) => boolean): keyof Obj | undefined {
  for (const key in object) {
    if (Object.prototype.hasOwnProperty.call(object, key) && pred(object[key])) return key;
  }
  return undefined;
}

function build<V extends Unit>(args: Args<V>): MatchFn<V> {
  return (s, options = {}) => {
    const width = options.width;
    const re = (width && args.match[width]) || args.match.wide!;
    const m = s.match(re);
    if (!m) return null;
    const matched = m[0];
    const pats = (width && args.parse[width]) || args.parse.wide!;
    const key = (Array.isArray(pats)
      ? findIndex(pats, (p) => p.test(matched))
      : findKey(pats, (p: any) => p.test(matched))) as V extends Period ? string : number;
    const value = key as unknown as V;
    return { value, rest: s.slice(matched.length) };
  };
}

const day = build<Day>({
  match: { wide: /^(sun|mon|tue)/i },
  parse: { wide: [/^s/i, /^m/i, /^t/i] },
});
const period = build<Period>({
  match: { narrow: /^(a|p)/i, wide: /^(am|pm)/i },
  parse: { wide: { am: /^a/i, pm: /^p/i } },
});
console.log(JSON.stringify(day("Monday x", { width: "wide" })));
console.log(JSON.stringify(day("Tue")));
console.log(JSON.stringify(day("xyz")));
console.log(JSON.stringify(period("pm!", { width: "narrow" })));
console.log(JSON.stringify(period("am")));
