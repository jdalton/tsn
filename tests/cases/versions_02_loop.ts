// Local variable versions inside a loop: the loop is no longer entirely "frozen". There is a merge at the loop head (the version before entering the loop + the version on the back edge),
// Each assignment in the loop has its own version; when the checker says "the variable read here is definitely undefined", compile according to whether the read version is reliable.

// A variable declared in the loop body and also assigned in the loop body: previously no conclusion was given anywhere in the loop, and `const before = cur` reported "not supported yet".
function scan(xs: number[]): string {
  let out = "";
  for (const x of xs) {
    let cur: string | undefined = undefined;
    const before = cur;
    if (x > 1) cur = "n" + x;
    const after = cur;
    out += String(before) + "/" + String(after) + ";";
  }
  return out;
}

// Declared outside the loop, only assigned undefined inside the loop: the version merged at the loop head is reliable.
function drain(n: number): string {
  let pending: string | undefined = undefined;
  let out = "";
  let i = 0;
  while (i < n) {
    const seen = pending;
    out += String(seen) + ",";
    pending = undefined;
    i++;
  }
  const end = pending;
  return out + String(end);
}

// for initialization and step; do-while; the versions at continue / break also flow to the loop head / exit.
function steps(n: number): string {
  let out = "";
  for (let p: number | null = null, i = 0; i < n; i++) {
    const was = p;
    out += String(was) + " ";
    if (i === 1) continue;
    p = null;
  }
  let q: string | undefined = undefined;
  let k = 0;
  do {
    k++;
    if (k > 2) break;
    q = undefined;
  } while (true);
  const fin = q;
  return out + String(fin) + " " + k;
}

// An unreliable version is still read as-is: the value assigned in the loop comes from a variable that other functions can change, but the checker thinks it is still undefined.
let slot: string | undefined = undefined;
function fill(i: number): void {
  slot = "filled" + i;
}
function takeAll(n: number): string {
  let c: string | undefined = undefined;
  let out = "";
  for (let i = 0; i < n; i++) {
    slot = undefined;
    fill(i);
    c = slot;
    const d: string | undefined = c;
    out += (d ?? "none") + ",";
  }
  const last: string | undefined = c;
  return out + (last ?? "none");
}

// The merge at the loop head is unreliable (the back edge brings other values): read as-is where it is read.
function carry(xs: (string | undefined)[]): string {
  let last: string | undefined = undefined;
  let out = "";
  for (const x of xs) {
    out += (last ?? "-") + ",";
    last = x;
  }
  return out + (last ?? "-");
}

console.log(scan([1, 2, 3]));
console.log(drain(2));
console.log(steps(3));
console.log(takeAll(2));
console.log(carry(["a", undefined, "c"]));
