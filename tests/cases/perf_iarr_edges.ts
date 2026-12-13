// Arrays whose elements are stored as int64 (codegen/arrkinds.rs, arrint.rs): the edges of the storage-location classes must not be missed.
// A top-level array used inside a function (usage in a closure) must also be joined into one class with the parameter, and the whole class falls back to double; otherwise the parameter forms its own class and is judged Int,
// The call site passes a double array to an int64 parameter.
const tbl: number[] = [3, 5, 9, 12, 20, 31];

function find(t: number[], x: number): boolean {
  let lo = 0;
  let hi = t.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (x < t[mid]) hi = mid - 1;
    else if (x > t[mid]) lo = mid + 1;
    else return true;
  }
  return false;
}

function probe(x: number): boolean {
  return find(tbl, x);
}

let hits = 0;
for (let i = 0; i < 40; i++) if (probe(i)) hits++;
console.log("hits", hits);

// Replacing an array variable with a whole new array literal (the left-hand side's representation is an array of int64 elements)
function rebuild(): number {
  let xs: number[] = [1];
  for (let i = 0; i < 3; i++) {
    xs = [i, i * 2, i * 3];
  }
  return xs.length * 100 + xs[0] + xs[2];
}
console.log("rebuild", rebuild());

// Comparison of two int64-element sides: compare as integers, without switching to double
function scan(): number {
  const a: number[] = [];
  for (let i = 0; i < 5; i++) a.push(i * 10 - 20);
  let i = 0;
  while (i < a.length && a[i] < 5) i++;
  let eq = 0;
  if (a[1] === a[1]) eq++;
  if (a[2] !== a[3]) eq += 10;
  if (a[0] >= a[1]) eq += 100;
  if (a[4] > a[3]) eq += 1000;
  return i * 100000 + eq;
}
console.log("scan", scan());
