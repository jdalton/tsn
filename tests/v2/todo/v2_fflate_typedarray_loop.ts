// Not in the suite (todo/): the fflate library workload's inner loop, which is correct but far too slow in v2.
//
// The fflate workload (tools/v2-libbench.sh fflate) is NOT broken: on master 7b859a735 the whole bench program runs to
// completion and every line of its stdout equals bench.node.txt (all 17 checksums, `small-gzip 20000`). What fails is the
// time: 79 s against v1's 23 s, i.e. over the bench's 60 s LIMIT (rc 124 / fail:run, and Node's own row is rc1 in that
// workload, so the table cannot even compare the two). The whole cost is the element access of a Uint8Array inside the
// huffman loops: this program below (40M reads through a Uint8Array-typed parameter) takes
//
//   v2 1379 ms      v1 22 ms      node 24 112 ms
//
// for the same answer 5347901440. The generated C of the loop is fully generic (see `sum` in the emitted C):
//
//   v5 = tsn2p_getm(v2, k_length, &pic);            // .length, through the PIC, every iteration
//   v8 = tsn2_numr(v0); v9 = tsn2_get_elem(v2, v8); // a[i]: the boxed index + the generic element path
//   v10 = tsn2p_tonum(v9);                          // and unboxed again
//
// i.e. no specialization of typed-array element access: the receiver is a TsnV, the index and the element are boxed
// numbers, and the element read dispatches on the object kind. Making it fast is a typed-array element prediction in the
// solver / LIR / emitter (src/predict.rs, src/lir*, src/emit_c*) — another lane's files, on the do-not-touch list
// of this batch — not a runtime change: `TSN_V2_OPT=ek` and `TSN_V2_OPT=numprim` do not help (1369 ms / 1379 ms).
// TSN_V2_OPT=eager does not finish the benchmark above within its 60 s.
//
// Output (both sides): sum 5347901440 ms <n>
export {};
const N = 4 * 1024 * 1024;
const a = new Uint8Array(N);
for (let i = 0; i < N; i++) a[i] = (i * 31) & 255;
function sum(a: Uint8Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i];
  return s;
}
function count(a: Uint8Array, v: number): number {
  let c = 0;
  for (let i = 0; i < a.length; i++) if (a[i] === v) c++;
  return c;
}
const t = Date.now();
let r = 0;
for (let k = 0; k < 10; k++) r += sum(a) + count(a, k);
console.log("sum", r, "ms", Date.now() - t);
