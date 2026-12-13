// K2: a const arrow function inside a loop that doesn't capture locals (no environment) must also have an integer version lami_N, which the dispatch at the start of the F64 version will call
let seed = 7;
function rnd(n: number): number {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed % n;
}
const alpha = ["a", "Z", "0", "9", ".", "@"];
const out: string[] = [];
for (let k = 0; k < 6; k++) {
  const part = (m: number): string => {
    let s = "";
    const len = rnd(m);
    for (let i = 0; i < len; i++) s += alpha[rnd(alpha.length)];
    return s;
  };
  const shape = rnd(3);
  out.push(shape === 0 ? part(12) : shape === 1 ? part(5) + "@" + part(8) : part(3));
}
console.log(out.join(","));
