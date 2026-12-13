// Random comparison for path: build a batch of paths from a fixed pseudo-random sequence (slashes, dots, letters, Chinese, spaces),
// run each through normalize / dirname / basename / extname / parse / format / isAbsolute,
// then randomly pair them to compute relative / join / resolve. The pseudo-random numbers are generated locally (linear congruential), so Node and tsn get the same inputs.
import { join, resolve, dirname, basename, extname, relative, isAbsolute, normalize, parse, format } from "node:path";

let seed = 12345;
function nextRandom(n: number): number {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed % n;
}

const alphabet = "/.aB中 🀄";
function randomPath(): string {
  const len = nextRandom(11);
  let s = "";
  for (let i = 0; i < len; i++) {
    const at = nextRandom(alphabet.length);
    s += alphabet.slice(at, at + 1);
  }
  return s;
}

let count = 0;
let mismatches = 0;
const paths: string[] = [];
for (let i = 0; i < 120; i++) paths.push(randomPath());

for (const s of paths) {
  const p = parse(s);
  console.log(
    "[" + s + "] " +
    "norm[" + normalize(s) + "] " +
    "dir[" + dirname(s) + "] " +
    "base[" + basename(s) + "] " +
    "ext[" + extname(s) + "] " +
    "abs" + (isAbsolute(s) ? "1" : "0") + " " +
    "parse(" + p.root + "|" + p.dir + "|" + p.base + "|" + p.ext + "|" + p.name + ") " +
    "fmt[" + format(p) + "] " +
    "res[" + resolve(s).length + "," + (resolve(s).startsWith("/") ? "abs" : "rel") + "]"
  );
  count++;
}

// Random pairwise pairing
for (let i = 0; i + 1 < paths.length; i = i + 2) {
  const a = paths[i];
  const b = paths[i + 1];
  console.log(
    "对 [" + a + "] [" + b + "] " +
    "rel[" + relative(a, b) + "] " +
    "join[" + join(a, b) + "] " +
    "join3[" + join(a, "c", b) + "]"
  );
}

// Random basename with suffix
const suffixPool = [".txt", "txt", ".", "", "a", "中"];
for (let i = 0; i < paths.length; i = i + 3) {
  const s = paths[i];
  const sfx = suffixPool[i % suffixPool.length];
  console.log("后缀 [" + s + "] [" + sfx + "] → [" + basename(s, sfx) + "]");
}

console.log("共 " + String(count) + " 个样本，mismatch " + String(mismatches));
