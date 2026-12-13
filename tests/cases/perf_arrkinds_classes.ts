// Storage-location classes for array elements (codegen/arrkinds.rs): number[] that can alias each other are merged into one class, and any unsupported use anywhere makes the whole class fall back to double.
// With TSN_ARRKIND_DUMP=1 you should see (order unspecified):
//   Int [p prog]        -- argument -> parameter on a direct call by name (read-only parameter)
//   Int [holes]
//   F64 [st~ buf~]      -- let buf = st joins them into one class; "stores only integers" is currently still proven per variable (intarr.rs does not recognize aliases),
//                          Unioning whole classes by the written values has to wait for K2's kind fixed point
//   F64 [xs!~], F64 [ys!~] -- ys.push(...xs): neither side is supported
//   F64 [cs!]           -- used in a closure
//   F64 [fr~]           -- has stored a non-integer
//   F64 [sq!]           -- uses join
// For now it only classifies and does not change generated code: output must match Node.
function sumProg(p: number[], n: number): number {
  let s = 0;
  for (let i = 0; i < n; i++) s += p[i] * (i + 1);
  return s;
}

const st: number[] = [];
for (let i = 0; i < 10; i++) st.push(i * 3);
const buf = st;
buf[2] = buf[1] + buf[3];
let total = 0;
for (let i = 0; i < buf.length; i++) total += st[i];
console.log("st", total, st.length, buf[2]);

const prog: number[] = [5, 1, 4, 1, 5, 9, 2, 6];
console.log("prog", sumProg(prog, prog.length));

const xs: number[] = [1, 2, 3];
const ys: number[] = [];
ys.push(...xs);
ys.push(4);
console.log("ys", ys.length, ys[0], ys[3]);

const cs: number[] = [7, 8];
const get = (i: number) => cs[i];
console.log("cs", get(0) + get(1));

const fr: number[] = [];
for (let i = 0; i < 4; i++) fr.push(i / 2);
console.log("fr", fr[1], fr[3]);

const sq: number[] = [];
for (let i = 0; i < 5; i++) sq.push(i * i);
console.log("sq", sq.join(","));

// Out-of-bounds read yields undefined
const holes: number[] = [1, 2, 3];
console.log("holes", holes[1], holes[5], holes.length);
