// cubejs: Rubik's cube model and the two-phase (Kociemba) solver: build the pruning tables once, scramble cubes with
// generated move sequences, solve them, and verify each solution by applying it.
import CubeNs from "cubejs";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Cube: any = (CubeNs as any).default ?? CubeNs;
Cube.initSolver();
const faces = "URFDLB", suff = ["", "2", "'"];
let h = 234, moves = 0, solved = 0;
for (let i = 0; i < 14; i++) {
  const seq: string[] = []; let last = -1; for (let k = 0; k < 18 + rnd(10); k++) { let f = rnd(6); while (f == last) f = rnd(6); last = f; seq.push(faces[f] + suff[rnd(3)]); }
  const cube = new Cube(); cube.move(seq.join(" ")); const state = cube.asString(), sol = cube.solve(22), inv = Cube.inverse(seq.join(" "));
  const c2 = Cube.fromString(state); c2.move(sol); if (c2.isSolved()) solved++; moves += sol.split(" ").length;
  h = hash(h, state + "|" + sol + "|" + inv + "|" + JSON.stringify(cube.toJSON()).length + "|" + c2.asString());
}
console.log("solved", solved, "moves", moves, "hash", h);
