// underscore: collection, object and function helpers over generated records: chain / map / filter / reduce / groupBy /
// sortBy / indexBy / countBy / partition / uniq / zip / flatten, object helpers, memoize / compose / partial.
// (_.template is in ../_fail/underscore-template: it needs new Function.)
import _ from "underscore";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
type Rec = { id: number; name: string; team: string; score: number; tags: string[]; meta: { level: number; city: string } };
function rec(i: number): Rec { const tags: string[] = []; const n = rnd(4); for (let k = 0; k < n; k++) tags.push(word()); return { id: i, name: word() + " " + word(), team: ["red", "blue", "green", "gold"][rnd(4)], score: rnd(10000) / 10, tags, meta: { level: rnd(9), city: word() } }; }
const fib = _.memoize((n: number): number => (n < 2 ? n : fib(n - 1) + fib(n - 2)));
const shout = _.compose((s: string) => s + "!", (s: string) => s.toUpperCase(), (r: Rec) => r.name);
const scale = _.partial((f: number, x: number) => Math.round(x * f), 3);
let h = 45, acc = 0;
for (let batch = 0; batch < 200; batch++) {
  const recs = _.times(500, (i: number) => rec(batch * 500 + i));
  const top = _.chain(recs).filter((r: Rec) => r.score > 300).sortBy((r: Rec) => -r.score).first(10).map((r: Rec) => r.id + ":" + r.score).value();
  const byTeam = _.groupBy(recs, "team"), counts = _.countBy(recs, (r: Rec) => r.meta.level), idx = _.indexBy(recs, "id");
  const [hi, lo] = _.partition(recs, (r: Rec) => r.score >= 500);
  h = hash(h, top.join() + JSON.stringify(_.mapObject(byTeam, (rs: Rec[]) => Math.round(_.reduce(rs, (a: number, r: Rec) => a + r.score, 0)))) + JSON.stringify(_.pairs(counts)));
  const tags = _.flatten(_.pluck(recs, "tags")), ut = _.uniq(tags);
  acc += hi.length - lo.length + _.size(idx) + ut.length + _.intersection(ut, words.slice(0, 7)).length + _.difference(words, ut).length + _.union(tags.slice(0, 50), tags.slice(25, 75)).length + _.without(tags, "alpha", "beta").length;
  acc += _.max(recs, (r: Rec) => r.score).id + _.min(recs, "score").id + _.zip(_.range(50), tags.slice(0, 50)).length + _.chunk(tags, 9).length + _.sortedIndex(_.sortBy(_.pluck(recs, "score")), 500) + _.findIndex(recs, { team: "gold" }) + _.where(recs, { team: "red" }).length;
  acc += _.some(recs, (r: Rec) => r.score > 999) ? 1 : 0; acc += _.every(recs, (r: Rec) => r.tags.length < 4) ? 1 : 0; acc += _.contains(ut, "mu") ? 1 : 0; acc += scale(batch) + fib(20 + (batch % 30)) % 1000;
  for (let i = 0; i < recs.length; i += 5) {
    const r = recs[i];
    const c = _.extend(_.clone(r), { extra: _.pick(r.meta, "city"), rest: _.omit(r, "tags", "meta") }, _.defaults({ score: -1 }, { rank: i }));
    if (!_.isEqual(c, r) && _.isEqual(_.clone(r), r) && _.isMatch(c, { team: r.team })) acc++;
    h = hash(h, shout(r) + _.keys(c).join() + _.escape("<" + r.name + " & \"x\">") + _.result(c, "rank") + _.property(["meta", "city"])(r) + _.invert({ a: r.team }).red + _.has(c, "extra") + _.isEmpty(r.tags) + _.isString(r.name) + _.isArray(r.tags) + _.isNumber(r.score) + _.isObject(r.meta) + _.isUndefined((r as any).nope));
  }
}
console.log("acc", acc, "hash", h);
