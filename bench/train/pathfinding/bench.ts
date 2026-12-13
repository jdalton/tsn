// pathfinding: grid path search over generated mazes with A*, best-first, breadth-first, Dijkstra, jump-point and
// bidirectional finders, several heuristics and diagonal rules, plus path compression / expansion / interpolation. (Not
// Util.smoothenPath: it assigns an undeclared variable, which the ES-module bundle Node and Bun run rejects.)
import * as PFNs from "pathfinding";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const PF: any = (PFNs as any).default ?? PFNs;
let h = 146, found = 0, steps = 0;
const finders = () => [new PF.AStarFinder(), new PF.AStarFinder({ diagonalMovement: PF.DiagonalMovement.OnlyWhenNoObstacles, heuristic: PF.Heuristic.octile, weight: 2 }), new PF.BestFirstFinder({ heuristic: PF.Heuristic.chebyshev, diagonalMovement: PF.DiagonalMovement.Always }), new PF.BreadthFirstFinder(), new PF.DijkstraFinder({ diagonalMovement: PF.DiagonalMovement.IfAtMostOneObstacle }),
  new PF.JumpPointFinder({ diagonalMovement: PF.DiagonalMovement.Never }), new PF.JumpPointFinder({ diagonalMovement: PF.DiagonalMovement.IfAtMostOneObstacle }), new PF.BiAStarFinder({ heuristic: PF.Heuristic.euclidean }), new PF.BiBreadthFirstFinder(), new PF.BiDijkstraFinder()];
for (let round = 0; round < 120; round++) {
  const W = 40 + rnd(40), H = 30 + rnd(30), m: number[][] = [];
  for (let y = 0; y < H; y++) { const row: number[] = []; for (let x = 0; x < W; x++) row.push(rnd(100) < 24 ? 1 : 0); m.push(row); }
  for (let k = 0; k < 6; k++) { const x = 2 + rnd(W - 4), y0 = rnd(H - 10); for (let y = y0; y < y0 + 10; y++) m[y][x] = 1; m[y0 + rnd(10)][x] = 0; }
  const sx = 0, sy = 0, ex = W - 1, ey = H - 1; m[sy][sx] = 0; m[ey][ex] = 0;
  const grid = new PF.Grid(m), fs = finders();
  for (let k = 0; k < fs.length; k++) { const p = fs[k].findPath(sx, sy, ex, ey, grid.clone()); if (p.length) { found++; steps += p.length; const sm = PF.Util.interpolate(p[0][0], p[0][1], p[p.length - 1][0], p[p.length - 1][1]), cp = PF.Util.compressPath(p), ex2 = PF.Util.expandPath(cp); h = hash(h, k + ":" + p.length + ":" + PF.Util.pathLength(p).toFixed(3) + ":" + sm.length + ":" + cp.length + ":" + ex2.length); } else h = hash(h, k + ":none"); }
  h = hash(h, PF.Util.interpolate(0, 0, 7, 3).join("|") + grid.isWalkableAt(1, 1) + grid.getNeighbors(grid.getNodeAt(1, 1), PF.DiagonalMovement.Always).length);
}
console.log("found", found, "steps", steps, "hash", h);
