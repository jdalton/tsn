// lokijs: an in-memory document database under generated operations: inserts, indexed finds with Mongo-style operators,
// chained where / simplesort / limit / map-reduce, dynamic views with filters and sorts, unique indexes, updates, removes, joins.
import LokiPkg from "lokijs";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const Loki: any = LokiPkg;
const db = new Loki("mem.db", { env: "NA" as any, autosave: false });
const users = db.addCollection("users", { indices: ["age", "dept"], unique: ["email"], disableMeta: false }), orders = db.addCollection("orders", { indices: ["userId"] });
let h = 152, acc = 0, dup = 0, next = 1;
const adults = users.addDynamicView("adults"); adults.applyFind({ age: { $gte: 30 } }); adults.applyWhere((u: any) => u.active); adults.applySimpleSort("score", { desc: true });
const byDept = users.addDynamicView("eng"); byDept.applyFind({ dept: { $in: ["alpha", "beta"] } }).applySortCriteria([["dept", false], ["age", true]]);
function user(): any { const id = next++; return { name: word() + id, email: (rnd(40) == 0 ? "dup" : "u" + id) + "@example.com", age: 18 + rnd(60), dept: words[rnd(6)], score: rnd(10000) / 100, tags: [word(), word()].slice(rnd(3)), active: rnd(4) != 0, address: { city: word(), zip: rnd(99999) } }; }
for (let i = 0; i < 6000; i++) {
  switch (rnd(12)) {
    case 0: case 1: case 2: try { const u = users.insert(user()); if (rnd(2)) orders.insert({ userId: u.$loki, total: rnd(50000) / 100, items: 1 + rnd(9), status: ["new", "paid", "sent"][rnd(3)] }); } catch (e) { dup++; } break;
    case 3: acc += users.find({ age: { $between: [25 + rnd(20), 50 + rnd(20)] }, dept: words[rnd(6)] }).length; break;
    case 4: acc += users.find({ $or: [{ score: { $gt: 95 } }, { tags: { $contains: "alpha" } }], active: true }).length + users.count({ "address.city": { $regex: /^a/ } }); break;
    case 5: { const r = users.chain().find({ dept: { $ne: "alpha" } }).where((u: any) => u.age % 2 == 0).compoundsort([["dept", false], ["score", true]]).offset(5).limit(10).data(); acc += r.length; if (r.length) h = hash(h, r[0].name + r[r.length - 1].score); break; }
    case 6: { const u = users.get(1 + rnd(next)); if (u) { u.score = rnd(10000) / 100; u.age++; u.tags.push(word()); users.update(u); } break; }
    case 7: if (users.count() > 2000) users.chain().find({ score: { $lt: 3 } }).limit(20).remove(); break;
    case 8: { const u = users.by("email", "u" + (1 + rnd(next)) + "@example.com"); if (u) acc += u.age; const o = users.findOne({ name: { $regex: [word().slice(0, 2), "i"] } }); if (o) acc++; break; }
    case 9: if (i % 40 == 0) { const mr = users.mapReduce((u: any) => [u.dept, u.score], (arr: any[]) => { const m: any = {}; for (const [d, s] of arr) m[d] = (m[d] ?? 0) + s; return Object.keys(m).sort().map(k => k + ":" + m[k].toFixed(1)).join(","); }); h = hash(h, mr); } break;
    case 10: if (i % 20 == 0) { h = hash(h, adults.count() + ":" + adults.data().slice(0, 3).map((u: any) => u.name).join(",") + ":" + byDept.data().length + ":" + users.maxRecord("age").value + ":" + users.avg("score").toFixed(3) + ":" + users.extract("dept").length); } break;
    default: if (i % 50 == 0) { const j = orders.chain().find({ status: "paid" }).eqJoin(users.data, "userId", "$loki", (l: any, r: any) => ({ n: r.name, t: l.total })).limit(5).data(); acc += j.length; orders.findAndUpdate({ status: "new", total: { $gt: 400 } }, (o: any) => { o.status = "paid"; }); orders.findAndRemove({ status: "sent", items: { $lte: 1 } }); }
  }
}
const ser = db.serialize(), db2 = new Loki("copy.db", { env: "NA" as any }); db2.loadJSON(ser);
console.log("users", users.count(), "orders", orders.count(), "dup", dup, "acc", acc, "hash", h, ser.length > 1000, db2.getCollection("users").count() === users.count(), db.listCollections().length);
