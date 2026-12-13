import "./preload";
import Fuse from "./src-upstream/src/entry";

// 确定的伪随机（两边一样）
let seed = 12345;
function rnd(): number {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
}
const syl = ["ka", "lo", "mi", "ra", "the", "on", "sea", "war", "old", "man", "tri", "ble", "zor", "qua", "ent", "dor"];
function word(): string {
  const n = 2 + Math.floor(rnd() * 3);
  let w = "";
  for (let i = 0; i < n; i++) w += syl[Math.floor(rnd() * syl.length)];
  return w;
}
function makeDocs(n: number) {
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({
      title: word() + " " + word() + " " + word(),
      author: { firstName: word(), lastName: word() },
      body: [word(), word(), word(), word(), word(), word()].join(" "),
    });
  }
  return out;
}

const N = 3000;
const queries: string[] = [];
for (let i = 0; i < 40; i++) queries.push(word());

// 1. 模糊搜索（建索引 + 搜索）
let sum = 0;
let cnt = 0;
const fuse = new Fuse(makeDocs(N), { keys: ["title", "author.firstName", "author.lastName"], includeScore: true });
for (const q of queries) {
  const rs = fuse.search(q, { limit: 20 });
  cnt += rs.length;
  for (const r of rs) sum += r.score ?? 0;
}
console.log("fuzzy", cnt, sum.toFixed(6));

// 2. 带 includeMatches 的全量搜索（不限条数）
let mcnt = 0;
const fm = new Fuse(makeDocs(N), { keys: ["title"], includeMatches: true, threshold: 0.3 });
for (const q of queries.slice(0, 15)) {
  for (const r of fm.search(q)) mcnt += (r.matches ?? []).length;
}
console.log("matches", mcnt);

// 3. 扩展搜索
const fe = new Fuse(makeDocs(N), { keys: ["title", "body"], useExtendedSearch: true });
let ecnt = 0;
for (const q of queries.slice(0, 15)) ecnt += fe.search("^" + q.slice(0, 3) + " | '" + q.slice(1, 4)).length;
console.log("extended", ecnt);

// 4. 词搜索
const ft = new Fuse(makeDocs(N), { keys: ["title", "body"], useTokenSearch: true, includeScore: true });
let tsum = 0;
for (const q of queries.slice(0, 15)) {
  for (const r of ft.search(q + " " + queries[(queries.indexOf(q) + 7) % queries.length], { limit: 10 })) tsum += r.score ?? 0;
}
console.log("token", tsum.toFixed(6));

// 5. 字符串列表
const words: string[] = [];
for (let i = 0; i < 20000; i++) words.push(word());
const fs = new Fuse(words, { includeScore: true });
let scnt = 0;
for (const q of queries.slice(0, 10)) scnt += fs.search(q, { limit: 50 }).length;
console.log("strings", scnt);
