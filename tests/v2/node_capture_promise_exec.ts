// v2 bug repro (todo): a number parameter captured by a closure nested inside a `new Promise` executor reads 0 under the
// default predictions (src/predict.rs); passes with TSN_V2_OPT=none. Blocks cases-node node_rl_02_grep_limit, node_http_18.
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
