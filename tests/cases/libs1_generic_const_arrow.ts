// A top-level const generic arrow function: the tuple stores a function taking a string parameter, and the generic function is called as I (colord's findValidColor)
type Parser<I> = [(input: I) => number | null, string];
const byLen = (s: string): number | null => (s.length > 3 ? s.length : null);
const byNum = (s: string): number | null => (/^\d+$/.test(s) ? Number(s) : null);
const find = <I,>(input: I, ps: Parser<I>[]): [number | null, string | undefined] => {
  for (let i = 0; i < ps.length; i++) {
    const r = ps[i][0](input);
    if (r !== null) return [r, ps[i][1]];
  }
  return [null, undefined];
};
const strs: Parser<string>[] = [[byNum, "num"], [byLen, "len"]];
console.log(JSON.stringify([find<string>("12", strs), find("hello", strs), find("ab", strs)]));
// The function in the tuple is stored by the tuple's declared type: (s: string) => ... is wrapped in a conversion before being put into Parser<unknown>
const anyP: Parser<unknown>[] = [[(u: unknown) => (typeof u === "number" ? u * 2 : null), "dbl"]];
console.log(JSON.stringify([find<unknown>(21, anyP), find<unknown>("x", anyP)]));
