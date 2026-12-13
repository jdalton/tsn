// An async caller (generic code) of a function whose direct entry takes an unboxed number (w153's repro, cases-node
// node_http_18): the caller must pass the unboxed representation (LIR verifier link check; predict.rs gen callers' sigs).
function collect(limit: number): Promise<number[]> {
  return new Promise((resolve) => {
    const out: number[] = [];
    const f = (x: number) => {
      if (out.length >= limit) return;
      out.push(x);
    };
    for (let i = 0; i < 10; i++) f(i);
    resolve(out);
  });
}
async function main(): Promise<void> {
  console.log((await collect(3)).join(","));
  console.log((await collect(5000)).join(","));
}
main();
