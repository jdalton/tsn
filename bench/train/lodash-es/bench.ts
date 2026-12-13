// lodash-es: a report over generated order records with a spread of lodash functions: collections (groupBy, sortBy, orderBy,
// keyBy, countBy, partition, uniqBy, chunk, zip), objects (get, set, merge, cloneDeep, pick, omit, mapValues, isEqual),
// strings (camelCase, kebabCase, startCase, truncate, escape, template-free padding) and function helpers (memoize, flow, curry).
import { groupBy, sortBy, orderBy, keyBy, countBy, partition, uniqBy, chunk, zip, flatMap, sumBy, maxBy, minBy, meanBy, range, difference, intersection, union, take, last,
  get, set, merge, cloneDeep, pick, omit, mapValues, isEqual, invert, toPairs, fromPairs, defaults, has,
  camelCase, kebabCase, snakeCase, startCase, capitalize, truncate, escape, padStart, words as splitWords, upperFirst,
  memoize, flow, curry, once, clamp, round, times, debounce, isPlainObject, isEmpty } from "lodash-es";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
type Order = { id: number; user: string; region: string; total: number; items: { sku: string; qty: number }[]; meta: { tags: string[]; src: { ch: string; ref?: string } } };
function order(i: number): Order {
  const items: { sku: string; qty: number }[] = []; const n = 1 + rnd(5);
  for (let k = 0; k < n; k++) items.push({ sku: word() + "-" + rnd(40), qty: 1 + rnd(9) });
  return { id: i, user: word() + rnd(40), region: ["eu", "us", "apac", "latam"][rnd(4)], total: rnd(100000) / 100, items, meta: { tags: [word(), word()], src: { ch: ["web", "app", "api"][rnd(3)], ref: rnd(2) == 0 ? word() : undefined } } };
}
let h = 15, acc = 0;
const slug = memoize((s: string) => kebabCase(s) + "/" + camelCase(s) + "/" + snakeCase(s));
const label = flow([startCase, (s: string) => truncate(s, { length: 14 }), (s: string) => padStart(s, 16, ".")]);
const price = curry((cur: string, digits: number, v: number) => cur + round(v, digits));
const eur = price("EUR")(1);
const init = once(() => ++acc);
for (let batch = 0; batch < 60; batch++) {
  const orders = times(500, (i) => order(batch * 500 + i));
  init();
  const byRegion = groupBy(orders, "region");
  const totals = mapValues(byRegion, (os) => round(sumBy(os, "total"), 2));
  h = hash(h, JSON.stringify(toPairs(totals).sort()) + JSON.stringify(invert(mapValues(totals, (v) => String(Math.floor(v / 1000))))));
  const top = take(orderBy(orders, ["region", "total"], ["asc", "desc"]), 20);
  const cheap = sortBy(orders, [(o) => o.items.length, "total"]).slice(0, 20);
  h = hash(h, top.map((o) => o.id).join() + cheap.map((o) => o.id).join());
  const users = keyBy(orders, "user"); const counts = countBy(orders, (o) => o.meta.src.ch);
  const [big, small] = partition(orders, (o) => o.total > 500);
  acc += Object.keys(users).length + counts.web + big.length - small.length + uniqBy(orders, (o) => o.user[0] + o.region).length;
  const skus = flatMap(orders, (o) => o.items.map((it) => it.sku));
  const a = skus.slice(0, 400), b = skus.slice(200, 600);
  acc += difference(a, b).length + intersection(a, b).length + union(a, b).length + chunk(skus, 7).length + zip(a, b, range(400)).length;
  acc += maxBy(orders, "total")!.id + minBy(orders, (o) => o.total)!.id + Math.round(meanBy(orders, "total")) + last(orders)!.id;
  for (const o of orders) {
    acc += get(o, "meta.src.ref", "none").length + get(o, ["items", 0, "qty"], 0) + (has(o, "meta.src.ref") ? 1 : 0);
    if (o.id % 10 == 0) {
      const c = cloneDeep(o); set(c, "meta.src.extra.depth[1]", o.id); merge(c, { meta: { tags: ["merged"], src: { ch: "x" } }, extra: { a: [1, { b: 2 }] } });
      if (!isEqual(c, o) && isEqual(cloneDeep(o), o)) acc++;
      h = hash(h, JSON.stringify(pick(c, ["id", "meta.src", "extra"])) + Object.keys(omit(c, ["items", "meta"])).join() + JSON.stringify(defaults({ id: 0 }, fromPairs([["k", o.user]]))));
      h = hash(h, slug(o.user + " " + o.region + "Order_" + (o.id % 50)) + label(o.items[0].sku + " in " + o.region) + eur(o.total) + escape("<" + o.user + " & \"co\">") + capitalize(o.region) + upperFirst(splitWords(o.user + "FooBar").join("|")));
      acc += clamp(o.total, 10, 100) + (isPlainObject(c) ? 1 : 0) + (isEmpty(c.meta.tags) ? 1 : 0);
    }
  }
}
const d = debounce(() => { acc++; }, 1000); d(); d.cancel();
console.log("acc", Math.round(acc * 100) / 100, "hash", h, "memo", (slug.cache as any).size);
