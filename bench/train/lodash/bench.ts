// lodash (the CommonJS build): collection, object, string and function helpers over generated records: chains, groupBy /
// orderBy / keyBy / partition, deep get / set / merge / cloneDeep / isEqual, string case helpers, debounce-free function tools.
import _ from "lodash";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function rec(i: number): any { return { id: i, name: word() + " " + word(), age: 18 + rnd(60), dept: words[rnd(6)], score: rnd(10000) / 100, tags: _.times(rnd(4), () => word()), address: { city: word(), geo: { lat: rnd(180) - 90, lng: rnd(360) - 180 } }, active: rnd(3) != 0 }; }
let h = 131, acc = 0;
const slow = _.memoize((n: number) => _.sum(_.range(n % 50))), pipeline = _.flow([(xs: number[]) => _.map(xs, x => x * 2), (xs: number[]) => _.filter(xs, x => x % 3 == 0), _.sum]), curried = _.curry((a: number, b: number, c: number) => a * b + c), addFive = _.partial(_.add, 5);
for (let round = 0; round < 500; round++) {
  const recs = _.times(120, i => rec(round * 1000 + i));
  const byDept = _.groupBy(recs, "dept"), stats = _.mapValues(byDept, g => ({ n: g.length, avg: _.round(_.meanBy(g, "score"), 2), top: _.maxBy(g, "score")!.id, ages: _.uniq(_.map(g, "age")).length }));
  const ordered = _.orderBy(recs, ["dept", "score", "id"], ["asc", "desc", "asc"]), [act, inact] = _.partition(recs, "active"), keyed = _.keyBy(recs, "id");
  const chain = _.chain(recs).filter(r => r.age > 30).flatMap("tags").countBy().toPairs().sortBy([(p: any) => -p[1], (p: any) => p[0]]).take(5).fromPairs().value();
  const cities = _(recs).map("address.city").uniq().sortBy().join(",");
  const a = recs[0], b = _.cloneDeep(a); _.set(b, "address.geo.alt", 5); _.set(b, ["tags", 2], "x"); const merged = _.merge({}, a, { address: { geo: { lat: 0 } }, extra: [1, { k: 2 }] }, _.pick(b, ["tags", "name"]));
  acc += _.sumBy(act, "age") + inact.length + (_.isEqual(a, _.cloneDeep(a)) ? 1 : 0) + (_.isEqual(a, b) ? 1 : 0) + _.get(keyed, [recs[5].id, "address", "geo", "lat"], 0) + _.size(chain) + slow(round) + pipeline(_.range(20)) + curried(2)(3)(round) + addFive(round) + _.sortedIndex(_.sortBy(_.map(recs, "age")), 40) + _.intersection(_.map(act, "age"), _.map(inact, "age")).length + _.chunk(recs, 7).length + _.xor([1, 2, round % 5], [2, 3]).length;
  const nm = a.name + "-" + recs[1].name;
  h = hash(h, JSON.stringify(stats) + _.map(ordered.slice(0, 4), "id").join() + JSON.stringify(chain) + cities.length + JSON.stringify(_.omit(merged, ["tags"])) + _.camelCase(nm) + _.kebabCase(nm) + _.snakeCase(nm) + _.startCase(nm) + _.upperFirst(_.truncate(nm, { length: 12 })) + _.padStart(String(round), 6, "0") + _.words(nm).length + _.escape("<" + nm + "&>") + _.deburr("déjà vu " + round) + _.zipObject(["a", "b"], _.at(a, ["age", "address.city"])).b + _.invert({ a: "x", b: "y" }).x + _.findLastIndex(recs, (r: any) => r.age > 70) + _.difference(_.keys(a), _.keys(merged)).length + _.defaultsDeep({ a: { b: 1 } }, { a: { c: 2 } }).a.c + _.inRange(round, 10, 20) + _.clamp(round, 5, 100) + _.toPairs(_.countBy(recs, r => _.floor(r.age, -1))).length);
}
console.log("acc", acc, "hash", h, _.VERSION.length > 0);
