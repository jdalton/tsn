// Fuzz2 root cause 2 (12 repros, GC build only): the zig clang folded fmod so that `NaN % x` / `x % NaN` produced a NaN bit pattern
// on which `x != x` was false (console.log printed nothing, toFixed/toPrecision took the finite path). Fixed with -fno-builtin-fmod.
function run(): void {
  let a: number = -Infinity;
  a ^= a / a;
  a %= "a".charCodeAt(5);
  console.log(a);
  const one: number = 1;
  console.log(("0".charCodeAt(1) % one).toPrecision(1));
  console.log(("".charCodeAt(-1) % "a".length).toFixed(1));
  const z: number = -0;
  console.log([-0].indexOf(z) % (z / z));
  console.log(String([0, 0, 1].findIndex((x) => x) % NaN));
  const arr: number[] = [-0, 0, 1, 0, 0];
  console.log(arr.push(arr.length % NaN));
  console.log(JSON.stringify(arr));
  const p: number = parseFloat(([] as number[]).join(""));
  console.log([0, -1, 0, 0, Infinity].indexOf(0) % p);
  console.log(parseFloat(NaN.toFixed(0)), [0, 0].indexOf(2) % NaN, "Zebra" + ("x".charCodeAt(3) % 2));
  const inf: number = 1 / [0][0];
  console.log(inf % 3, 3 % inf, (-inf) % 1, 5 % -inf, 0 % inf, "".charCodeAt(0) % inf);
}
run();
