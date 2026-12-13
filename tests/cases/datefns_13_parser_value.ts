// date-fns parse's YearParser: the type argument in `extends Parser<YearParserValue>` is not "an interface implemented by the class" (it is a plain object);
// In mapValue, `if (!r) return r;`: a parameter narrowed to null is handed to another result type
type ParseResult<T> = { value: T; rest: string } | null;
interface YearValue {
  year: number;
  isTwoDigitYear: boolean;
}
function mapValue<I, O>(r: ParseResult<I>, f: (v: I) => O): ParseResult<O> {
  if (!r) {
    return r;
  }
  return { value: f(r.value), rest: r.rest };
}
abstract class Parser<V> {
  run(s: string): ParseResult<V> {
    return this.parse(s);
  }
  protected abstract parse(s: string): ParseResult<V>;
}
class YearParser extends Parser<YearValue> {
  parse(s: string): ParseResult<YearValue> {
    const m = /^\d+/.exec(s);
    const num: ParseResult<number> = m ? { value: Number(m[0]), rest: s.slice(m[0].length) } : null;
    return mapValue(num, (year) => ({ year, isTwoDigitYear: s.length === 2 }));
  }
}
const p = new YearParser();
console.log(JSON.stringify(p.run("2021-x")), JSON.stringify(p.run("21")), JSON.stringify(p.run("abc")));
