// K1 (src/codegen/k1.rs): an integer-typed array read out of bounds yields undefined, and a read that is then used in arithmetic (result NaN),
// reads as an integer within redoable statements; when out of bounds it switches to the F64 version of the same function to redo the statement, yielding NaN like Node.
const tab = new Uint8Array(300);
for (let i = 0; i < tab.length; i++) tab[i] = (i * 37 + 11) & 15;

function cursor(syms: Int32Array, n: number, lens: Uint8Array): string {
  let p = 0;
  let w = 0;
  for (let i = 0; i < n; ++i) {
    const s = syms[i];
    w = (w + (p & 7)) | 0, p += lens[s];
    if (s > 250) p += lens[s + 40];
  }
  return "p " + p + " " + w + " " + (p + lens[3]);
}
const syms = new Int32Array(1000);
for (let i = 0; i < syms.length; i++) syms[i] = (i * 7919) % 251;
console.log(cursor(syms, 1000, tab));
syms[500] = 299;
console.log(cursor(syms, 1000, tab));
syms[600] = 400;
console.log(cursor(syms, 1000, tab));
console.log(cursor(syms, 400, tab));
