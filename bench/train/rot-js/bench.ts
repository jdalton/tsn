// rot-js: a roguelike toolkit driven by its seeded RNG: dungeon and cave generation (digger, uniform, cellular, mazes),
// field of view, pathfinding (A*, Dijkstra), lighting, noise, schedulers and text tokenising.
import * as ROT from "rot-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
let h = 215, cells = 0, seen = 0, steps = 0;
for (let round = 0; round < 70; round++) {
  ROT.RNG.setSeed(1000 + round); const W = 70, H = 40, free: Record<string, boolean> = {}, list: [number, number][] = [];
  const gen = [new ROT.Map.Digger(W, H, { dugPercentage: 0.4 }), new ROT.Map.Uniform(W, H, { roomDugPercentage: 0.3 }), new ROT.Map.Cellular(W, H, { connected: true } as any), new ROT.Map.DividedMaze(W, H), new ROT.Map.EllerMaze(W, H), new ROT.Map.Rogue(W, H, {} as any), new ROT.Map.IceyMaze(W, H, 2)][round % 7] as any;
  if (gen instanceof ROT.Map.Cellular) { gen.randomize(0.5); for (let k = 0; k < 4; k++) gen.create(); }
  gen.create((x: number, y: number, v: number) => { if (v == 0) { free[x + "," + y] = true; list.push([x, y]); } }); cells += list.length; if (list.length < 10) continue;
  const pass = (x: number, y: number) => free[x + "," + y] === true, a = list[ROT.RNG.getUniformInt(0, list.length - 1)], b = list[ROT.RNG.getUniformInt(0, list.length - 1)];
  const fov = new ROT.FOV.PreciseShadowcasting(pass), fov2 = new ROT.FOV.RecursiveShadowcasting(pass); let vis = 0; fov.compute(a[0], a[1], 12, (_x, _y, _r, v) => { if (v) vis++; }); fov2.compute90(b[0], b[1], 10, round % 8, () => { vis++; }); seen += vis;
  let pl = 0; new ROT.Path.AStar(b[0], b[1], pass, { topology: 8 }).compute(a[0], a[1], () => { pl++; }); let dl = 0; const dj = new ROT.Path.Dijkstra(b[0], b[1], pass, { topology: 4 }); for (let k = 0; k < 8; k++) { const c = list[ROT.RNG.getUniformInt(0, list.length - 1)]; dj.compute(c[0], c[1], () => { dl++; }); } steps += pl + dl;
  const light = new ROT.Lighting((x, y) => (pass(x, y) ? 0.3 : 0), { range: 9, passes: 2 }); light.setFOV(fov); light.setLight(a[0], a[1], [240, 200, 120]); light.setLight(b[0], b[1], "#48f"); let lit = 0, lum = 0; light.compute((_x, _y, c) => { lit++; lum += c[0] + c[1] + c[2]; });
  const noise = new ROT.Noise.Simplex(); let ns = 0; for (let y = 0; y < 30; y++) for (let x = 0; x < 30; x++) ns += noise.get(x / 9, y / 9);
  const sched = new ROT.Scheduler.Speed<any>(); for (let k = 0; k < 5; k++) sched.add({ id: k, getSpeed: () => 50 + k * 30 }, true); let order = ""; for (let k = 0; k < 40; k++) order += sched.next().id; const act = new ROT.Scheduler.Action<string>(); act.add("x", true, 1); act.add("y", true, 2); for (let k = 0; k < 10; k++) { order += act.next(); act.setDuration(1 + k % 3); }
  const eq = new ROT.EventQueue<string>(); for (let k = 0; k < 20; k++) eq.add("e" + k, ROT.RNG.getUniformInt(0, 100)); let evs = ""; for (let k = 0; k < 5; k++) evs += eq.get();
  const tokens = ROT.Text.tokenize("%c{red}" + word() + " %b{#00f}" + word() + "%c{} " + word() + " " + word(), 12), sg = new ROT.StringGenerator({ order: 3 }); for (const w of words) sg.observe(w); const name = sg.generate();
  h = hash(h, list.length + ":" + vis + ":" + pl + ":" + dl + ":" + lit + ":" + lum + ":" + ns.toFixed(6) + ":" + order + ":" + evs + ":" + tokens.length + ":" + name + ":" + ROT.RNG.getPercentage() + ":" + ROT.RNG.getNormal(0, 1).toFixed(6) + ":" + ROT.RNG.getWeightedValue({ a: 1, b: 3, c: 6 }) + ":" + ROT.Color.toHex(ROT.Color.interpolate([10, 20, 30], ROT.Color.fromString("goldenrod"), 0.4)) + ":" + ROT.RNG.shuffle([1, 2, 3, 4, 5]).join("") + ":" + ROT.DIRS[8].length);
}
console.log("cells", cells, "seen", seen, "steps", steps, "hash", h);
