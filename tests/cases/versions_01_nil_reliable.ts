// The first consumer of version-split local variables: the checker says "the variable read here is definitely undefined / null"; compile accordingly when the read version is reliable.
// Previously it only recognized "parameters that have never been assigned"; now it works by version: no one can modify a local variable that is not shared with a closure in a place the checker cannot see.
interface Ok<T> { value: T; rest: string }
type Res<T> = Ok<T> | null;

function mapValue<A, B>(r: Res<A>, f: (a: A) => B): Res<B> {
  if (!r) return r; // Parameter, the version at entry.
  return { value: f(r.value), rest: r.rest };
}

// A parameter that has been reassigned: the assigned value is exactly the one the checker thinks, so this version is also reliable.
function reset<A, B>(r: Res<A>, drop: boolean, f: (a: A) => B): Res<B> {
  if (drop) {
    r = null;
    return r;
  }
  if (r === null) return r;
  return { value: f(r.value), rest: r.rest };
}

// Local variable, where the place receiving it has no type annotation: previously it reported "not supported yet".
function pick(n: number): string {
  let cur: string | undefined = undefined;
  const seen = cur;
  if (n > 0) cur = "n" + n;
  const after = cur;
  return String(seen) + "/" + String(after);
}

// Both branches assign undefined: the merged version is reliable.
function both(flag: boolean): string {
  let v: number | undefined = 1;
  if (flag) {
    v = undefined;
  } else {
    v = undefined;
  }
  const w = v;
  return String(w);
}

// An unreliable version: the initial value reads a variable that other functions can change, but the checker thinks it is still undefined.
let pending: string | undefined = undefined;
function fill(): void {
  pending = "filled";
}
function take(): string {
  pending = undefined;
  fill();
  const copy: string | undefined = pending;
  return copy ?? "none";
}

// A variable assigned in a loop: no reliable conclusion is given; read it as-is.
function loop(xs: (string | undefined)[]): string {
  let last: string | undefined = undefined;
  let out = "";
  for (const x of xs) {
    out += (last ?? "-") + ",";
    last = x;
  }
  return out + (last ?? "-");
}

console.log(mapValue<number, string>(null, (n) => "v" + n) === null, mapValue({ value: 2, rest: "r" }, (n) => "v" + n)?.value);
console.log(reset<number, number>({ value: 1, rest: "" }, true, (n) => n + 1) === null, reset({ value: 1, rest: "x" }, false, (n) => n + 1)?.value, reset<number, number>(null, false, (n) => n) === null);
console.log(pick(0), pick(3));
console.log(both(true), both(false));
console.log(take());
console.log(loop(["a", undefined, "c"]));
