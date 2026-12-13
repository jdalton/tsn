// ramda: point-free pipelines over generated records: pipe / compose, map / filter / reduce / groupBy / sortWith, lenses,
// evolve, mergeDeep, paths, transducers, currying and placeholders.
import * as R from "ramda";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
type Emp = { id: number; name: string; dept: string; salary: number; skills: string[]; addr: { city: string; geo: { lat: number; lng: number } }; boss?: number };
function emp(i: number): Emp {
  const skills: string[] = []; const n = 1 + rnd(4); for (let k = 0; k < n; k++) skills.push(word());
  return { id: i, name: word() + " " + word(), dept: ["eng", "ops", "sales", "legal", "hr"][rnd(5)], salary: 30000 + rnd(90000), skills, addr: { city: word(), geo: { lat: rnd(180) - 90, lng: rnd(360) - 180 } }, boss: rnd(4) == 0 ? undefined : rnd(i + 1) };
}
const salaryLens = R.lensProp<Emp, "salary">("salary");
const latLens = R.lensPath<Emp, number>(["addr", "geo", "lat"]);
const raise = R.curry((pct: number, e: Emp) => R.over(salaryLens, (s: number) => Math.round(s * (1 + pct / 100)), e));
const initials = R.pipe(R.prop("name") as (e: Emp) => string, R.split(" "), R.map(R.head), R.join(""), R.toUpper);
const payroll = R.pipe(R.groupBy((e: Emp) => e.dept), R.map(R.pipe(R.map((e: Emp) => e.salary), R.sum)), R.toPairs, R.sortBy(R.prop(0) as any));
const topPaid = R.pipe(R.sortWith<Emp>([R.descend(R.prop("salary")), R.ascend(R.prop("id"))]), R.take(10), R.map(R.pick(["id", "salary"])));
const skillCount = R.pipe(R.chain((e: Emp) => e.skills), R.countBy(R.identity), R.toPairs, R.sortWith([R.descend(R.nth(1) as any), R.ascend(R.nth(0) as any)]), R.take(5));
const normalize = R.evolve({ name: R.pipe(R.trim, R.toLower), skills: R.pipe(R.uniq, R.sortBy(R.identity)), addr: { city: R.toUpper } });
const xf = R.compose(R.filter((e: Emp) => e.salary > 60000), R.map((e: Emp) => e.addr.geo.lng), R.take(200));
let h = 16, acc = 0;
for (let batch = 0; batch < 100; batch++) {
  const emps = R.times((i) => emp(batch * 400 + i), 400);
  h = hash(h, JSON.stringify(payroll(emps)) + JSON.stringify(topPaid(emps)) + JSON.stringify(skillCount(emps)));
  const raised = R.map(raise(batch % 7), emps);
  acc += R.sum(R.map(R.view(salaryLens), raised)) - R.reduce((a: number, e: Emp) => a + e.salary, 0, emps);
  acc += R.transduce(xf, R.add, 0, emps) + R.into([], xf, emps).length;
  const norm = R.map(normalize, emps) as Emp[];
  h = hash(h, R.join(",", R.map(initials, R.take(40, emps))) + R.pluck("name", R.take(5, norm)).join());
  const [senior, junior] = R.partition(R.propSatisfies(R.gt(R.__, 70000), "salary"), emps);
  const index = R.indexBy(R.pipe(R.prop("id"), String), emps);
  acc += senior.length * 2 + junior.length + R.keys(index).length + R.length(R.uniqBy(R.path(["addr", "city"]), emps));
  for (let i = 0; i < emps.length; i += 8) {
    const e = emps[i];
    const m = R.mergeDeepRight(e, { addr: { geo: { lat: 0 }, zip: "z" + i }, tags: ["m"] }) as any;
    const moved = R.set(latLens, R.pathOr(0, ["addr", "geo", "lng"], e), e);
    acc += R.view(latLens, moved) + (R.equals(R.dissocPath(["addr", "zip"], R.dissoc("tags", m)), R.assocPath(["addr", "geo", "lat"], 0, e)) ? 1 : 0) + (R.whereEq({ dept: "eng" }, e) ? 1 : 0);
    h = hash(h, R.pipe(R.toPairs, R.map(([k, v]: [string, any]) => k + ":" + R.type(v)), R.join(";"))(m));
  }
  const zipped = R.zipWith((a: Emp, b: Emp) => a.salary - b.salary, emps, R.reverse(emps));
  acc += R.reduce(R.max, -Infinity, zipped) as number + R.median(zipped) + R.length(R.splitEvery(7, zipped)) + R.length(R.aperture(3, R.range(0, 50))) + R.findIndex(R.propEq(batch * 400 + 77, "id"), emps);
  h = hash(h, JSON.stringify(R.xprod(R.take(3, R.uniq(R.pluck("dept", emps))), [1, 2])) + JSON.stringify(R.groupWith((a: number, b: number) => a % 2 === b % 2, R.take(30, R.pluck("id", emps)))));
}
console.log("acc", acc, "hash", h);
