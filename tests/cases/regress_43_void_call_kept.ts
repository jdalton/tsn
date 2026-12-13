// Bug: when an expression whose value is definitely undefined / null (such as calling a void function) is used in concatenation, printing, comparison, ??, etc., the entire call is dropped and its side effects vanish.
let steps = 0;
function note(s: string): void {
  steps += 1;
  console.log("note " + s + " #" + steps);
}
function undef(s: string): undefined {
  steps += 1;
  console.log("undef " + s + " #" + steps);
  return undefined;
}
function nul(s: string): null {
  steps += 1;
  console.log("nul " + s + " #" + steps);
  return null;
}
class Audit {
  size = 0;
  record(s: string): void { this.size += 1; console.log("[audit] " + s + " (#" + this.size + ")"); }
}
const audit = new Audit();
// 1. String concatenation.
console.log("x " + note("a"));
console.log(note("b") + " y");
console.log("summary " + audit.record("summary") + " steps=" + steps);
// 2. Template strings.
console.log(`t ${note("c")} u`);
console.log(`u ${undef("d")} v`);
console.log(`v ${nul("e")}`);
// 3. console.log arguments.
console.log(note("f"));
console.log(undef("g"));
console.log(nul("h"));
// 4. String()
console.log(String(note("i")));
console.log(String(nul("j")));
// 5. Store into unknown.
const u: unknown = note("k");
console.log(typeof u);
// 6. Store into a nullable variable.
const m: number | undefined = undef("l");
console.log(m === undefined);
const k: string | null = nul("m");
console.log(k === null);
// 7. Compare with undefined / null.
console.log(undef("n") === undefined);
console.log(nul("o") === null);
console.log(nul("p") == undefined);
console.log(undef("q") !== undefined);
console.log(undefined === undef("q2"));
// 8. ?? and ||.
const d1: number = undef("r") ?? 5;
console.log(d1);
const d2: string = nul("s") ?? "dflt";
console.log(d2);
// 9. Conditions.
if (undef("t")) console.log("bad"); else console.log("falsy ok");
console.log(nul("u") ? "bad" : "falsy ok");
console.log(!undef("v"));
// 10. Pass to a nullable parameter, return from a function.
function show(x?: number): string { return x === undefined ? "none" : "some " + x; }
console.log(show(undef("w")));
function pass(): number | undefined { return undef("x"); }
console.log(pass() === undefined);
function pass2(): unknown { return note("y"); }
console.log(pass2() === undefined);
// 11. Put into an array / object.
const arr: (number | undefined)[] = [1, undef("z"), 3];
console.log(arr.length, arr[1] === undefined);
const obj: { a: number; b?: string } = { a: 1, b: undef("aa") };
console.log(obj.a, obj.b === undefined);
// 12. typeof
console.log(typeof undef("bb"));
console.log(typeof nul("cc"));
function num(): number { steps += 1; return 1; }
console.log(typeof num());
// 13. Variables declared with type void / undefined / null: the call in the initializer still runs.
const r1 = note("dd");
const r2: undefined = undef("ee");
const r3: null = nul("ff");
console.log(r2 === undefined, r3 === null);
// 14. A class instance is always "truthy", but the call that creates it must not be dropped.
function mk(): Audit { steps += 1; return audit; }
if (mk()) console.log("truthy ok");
console.log("steps " + steps + " size " + audit.size);
