// sift + mingo: filter generated documents with MongoDB query objects (comparison, logical, element, array and regex
// operators, nested paths) and run aggregation pipelines ($match / $group / $sort / $project / $unwind / $lookup-free stages).
import sift from "sift";
import { Query, Aggregator, find } from "mingo";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function doc(i: number): any { return { _id: i, name: word() + rnd(99), age: 15 + rnd(70), dept: words[rnd(6)], score: rnd(10000) / 100, tags: [word(), word(), word()].slice(rnd(4)), address: { city: word(), zip: String(10000 + rnd(89999)), geo: { lat: rnd(180) - 90 } }, orders: Array.from({ length: rnd(4) }, () => ({ total: rnd(50000) / 100, status: ["new", "paid", "sent"][rnd(3)], items: 1 + rnd(9) })), active: rnd(3) != 0, manager: rnd(5) == 0 ? null : { name: word(), level: rnd(5) }, joined: new Date(Date.UTC(2015 + rnd(10), rnd(12), 1 + rnd(28))) }; }
const queries: any[] = [{ age: { $gt: 40 }, active: true }, { dept: { $in: ["alpha", "beta"] }, score: { $gte: 50, $lt: 90 } }, { $or: [{ "address.city": "gamma" }, { tags: "alpha" }, { "manager.level": { $gte: 4 } }] }, { tags: { $all: ["alpha", "beta"] } }, { tags: { $size: 2 }, name: /^[a-e]/ }, { orders: { $elemMatch: { status: "paid", total: { $gt: 250 } } } }, { manager: null }, { "orders.items": { $gt: 7 } }, { $nor: [{ active: true }, { age: { $lt: 30 } }] }, { age: { $mod: [7, 3] } }, { "address.zip": { $regex: "^9", $options: "i" } }, { manager: { $exists: true, $ne: null }, "manager.name": { $nin: ["alpha", "mu"] } }, { $and: [{ score: { $not: { $lt: 20 } } }, { joined: { $gte: new Date(Date.UTC(2020, 0, 1)) } }] }, { "address.geo.lat": { $lte: 0 }, tags: { $ne: "server" } }, { name: { $type: "string" }, orders: { $not: { $size: 0 } } }];
const pipelines: any[][] = [[{ $match: { active: true } }, { $group: { _id: "$dept", n: { $sum: 1 }, avg: { $avg: "$score" }, oldest: { $max: "$age" }, names: { $push: "$name" } } }, { $project: { n: 1, avg: { $round: ["$avg", 2] }, oldest: 1, first: { $arrayElemAt: ["$names", 0] } } }, { $sort: { n: -1, _id: 1 } }],
  [{ $unwind: "$orders" }, { $match: { "orders.status": { $ne: "new" } } }, { $group: { _id: { dept: "$dept", status: "$orders.status" }, total: { $sum: "$orders.total" }, items: { $sum: "$orders.items" } } }, { $sort: { total: -1 } }, { $limit: 5 }, { $project: { _id: 0, key: { $concat: ["$_id.dept", "/", "$_id.status"] }, total: { $trunc: ["$total", 1] }, items: 1 } }],
  [{ $addFields: { decade: { $subtract: ["$age", { $mod: ["$age", 10] }] }, ntags: { $size: "$tags" }, year: { $year: "$joined" }, senior: { $cond: [{ $gte: ["$age", 60] }, "yes", "no"] } } }, { $bucket: { groupBy: "$score", boundaries: [0, 25, 50, 75, 101], default: "other", output: { n: { $sum: 1 }, tags: { $sum: "$ntags" }, decades: { $addToSet: "$decade" } } } }],
  [{ $sort: { score: -1, _id: 1 } }, { $skip: 3 }, { $limit: 20 }, { $project: { name: { $toUpper: "$name" }, city: "$address.city", big: { $filter: { input: "$orders", as: "o", cond: { $gt: ["$$o.total", 200] } } }, lvl: { $ifNull: ["$manager.level", -1] } } }, { $match: { "big.0": { $exists: true } } }, { $count: "n" }],
  [{ $facet: { byDept: [{ $sortByCount: "$dept" }], ages: [{ $group: { _id: null, min: { $min: "$age" }, max: { $max: "$age" }, sd: { $stdDevPop: "$age" } } }], tags: [{ $unwind: "$tags" }, { $group: { _id: "$tags", n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } }, { $limit: 3 }] } }]];
const sifters = queries.map(q => sift(q)), mq = queries.map(q => new Query(q)), aggs = pipelines.map(p => new Aggregator(p));
let h = 153, matched = 0, agree = 0;
for (let i = 0; i < 60; i++) {
  const docs: any[] = []; for (let k = 0; k < 300; k++) docs.push(doc(i * 1000 + k));
  for (let q = 0; q < queries.length; q++) { const a = docs.filter(sifters[q] as any), b = docs.filter(d => mq[q].test(d)); matched += a.length; if (a.length === b.length) agree++; h = hash(h, q + ":" + a.length + ":" + b.length + ":" + (a[0]?._id ?? "")); }
  for (let p = 0; p < aggs.length; p++) { const r = aggs[p].run(docs); h = hash(h, JSON.stringify(r).slice(0, 600)); }
  const cur = find(docs, { age: { $gte: 30 } }, { name: 1, age: 1, "address.city": 1 }).sort({ age: -1, name: 1 }).skip(2).limit(4).all(); h = hash(h, JSON.stringify(cur));
}
console.log("matched", matched, "agree", agree, "hash", h);
