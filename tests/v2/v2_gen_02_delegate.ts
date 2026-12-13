export {};
// yield*: delegation to generators and arrays, the delegate's return value, throw / return forwarding
function* inner(): Generator<string, string, any> {
  try {
    const x: any = yield "in-1";
    console.log("inner got", x);
    yield "in-2";
    return "inner done";
  } finally {
    console.log("inner finally");
  }
}
function* outer(): Generator<any, string, any> {
  yield "out-start";
  const r = yield* inner();
  console.log("delegate returned", r);
  yield* [7, 8, 9];
  return "outer done";
}
const o = outer();
const seen: any[] = [];
let step = o.next();
while (!step.done) {
  seen.push(step.value);
  step = o.next("v" + seen.length);
}
console.log(seen.join(","), step.value);
const o2 = outer();
o2.next();
o2.next();
console.log(o2.return("early"));
console.log(o2.next());
function* catching(): Generator<number, void, any> {
  try {
    yield 1;
  } catch (e: any) {
    console.log("inner caught", e.message);
    yield 2;
  }
}
function* wrap(): Generator<number, void, any> {
  yield* catching();
  yield 3;
}
const w = wrap();
console.log(w.next(), w.throw(new Error("boom")), w.next(), w.next());
function* deep(n: number): Generator<number, number, unknown> {
  if (n === 0) return 0;
  yield n;
  const r: number = yield* deep(n - 1);
  return r + n;
}
const d = deep(4);
let st = d.next();
const vals: number[] = [];
while (!st.done) { vals.push(st.value); st = d.next(); }
console.log(vals.join(" "), "sum", st.value);
