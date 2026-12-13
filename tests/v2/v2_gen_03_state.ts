export {};
// values live across yields (numbers, booleans, strings, cells) and try regions spanning yields
function* machine(limit: number): Generator<string, number, any> {
  let sum = 0.5;
  let flag = false;
  let label = "s";
  const bump = () => { sum += 1; };
  for (let i = 0; i < limit; i++) {
    try {
      if (i === 2) throw new Error("at two");
      const r: any = yield `${label}${i} sum=${sum} flag=${flag}`;
      if (r === "flip") flag = !flag;
      label += i;
    } catch (e: any) {
      const r2: any = yield "caught " + e.message;
      sum += r2 === undefined ? 100 : r2;
    } finally {
      bump();
    }
  }
  return sum;
}
const m = machine(4);
const out: string[] = [];
let s = m.next();
let k = 0;
while (!s.done) {
  out.push(String(s.value));
  s = m.next(k % 2 === 0 ? "flip" : 1000);
  k++;
}
console.log(out.join(" | "), "=>", s.value);
// a finally that yields while returning
function* yieldInFinally(): Generator<string, string, any> {
  try {
    return "result";
  } finally {
    yield "from finally";
  }
}
const y = yieldInFinally();
console.log(y.next(), y.next(), y.next());
// return() while suspended inside try/finally that yields
const z = yieldInFinally();
console.log(z.next(), z.return("forced"), z.next());
// generators as iterator objects by hand
function take(g: Generator<number, void, any>, n: number): number[] {
  const r: number[] = [];
  while (r.length < n) {
    const st = g.next();
    if (st.done) break;
    r.push(st.value);
  }
  return r;
}
function* range(a: number, b: number): Generator<number, void, any> {
  for (let i = a; i < b; i++) yield i;
}
console.log(take(range(3, 100), 5), take(range(0, 2), 5));
