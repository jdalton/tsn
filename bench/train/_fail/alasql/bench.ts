// FAILS on v2: build: `require.specified` (`require` used as a value; alasql.fs.js). Node / Bun cannot bundle it either (react-native-fs); the program runs under plain node.
// alasql: an in-memory SQL database in JS: CREATE / INSERT / SELECT with JOIN, GROUP BY, ORDER BY, subqueries, aggregates, UPDATE / DELETE over generated tables.
import alasql from "alasql";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
alasql("CREATE TABLE users (id INT, name STRING, age INT, city STRING)");
alasql("CREATE TABLE orders (id INT, uid INT, amt FLOAT, status STRING)");
const cities = ["Oslo", "Rome", "Kyiv", "Lima", "Cairo", "Perth"], st = ["new", "paid", "sent", "done"];
for (let i = 0; i < 400; i++) alasql("INSERT INTO users VALUES (?,?,?,?)", [i, "user" + rnd(1000), 18 + rnd(60), cities[rnd(6)]]);
for (let i = 0; i < 3000; i++) alasql("INSERT INTO orders VALUES (?,?,?,?)", [i, rnd(400), rnd(100000) / 100, st[rnd(4)]]);
const queries = [
  "SELECT city, COUNT(*) AS n, AVG(age) AS a FROM users GROUP BY city ORDER BY n DESC, city",
  "SELECT u.name, SUM(o.amt) AS t FROM users u JOIN orders o ON u.id = o.uid WHERE o.status = ? GROUP BY u.name ORDER BY t DESC LIMIT 5",
  "SELECT status, MAX(amt), MIN(amt) FROM orders GROUP BY status",
  "SELECT * FROM users WHERE age > ? AND city IN ('Oslo','Rome') ORDER BY age, id LIMIT 8",
  "SELECT uid, COUNT(*) c FROM orders GROUP BY uid HAVING COUNT(*) > 8 ORDER BY uid",
  "SELECT name FROM users WHERE id IN (SELECT uid FROM orders WHERE amt > ?) ORDER BY name LIMIT 6",
];
let h = 1, acc = 0;
for (let i = 0; i < 1500; i++) { const q = i % 6; const p = q == 1 ? [st[rnd(4)]] : q == 3 ? [20 + rnd(40)] : q == 5 ? [900 + rnd(90)] : []; const r = alasql(queries[q], p); acc += r.length; h = hash(h, JSON.stringify(r)); if (i % 50 == 0) { alasql("UPDATE orders SET status = ? WHERE amt < ?", ["old", rnd(50)]); alasql("DELETE FROM orders WHERE id = ?", [rnd(3000)]); } }
console.log("acc", acc, "hash", h, alasql("SELECT COUNT(*) AS c FROM orders")[0].c);
