// Copied from the library directory; timing output moved from stdout to stderr so stdout is deterministic.
import MiniSearch from "./src/index";

// 确定的伪随机文档：建索引、精确 / 前缀 / 模糊搜索、自动补全、序列化再载入、删除
type Doc = { id: number; title: string; text: string; tag: string };
let seed = 12345;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const syl = ["ka", "lo", "mi", "ra", "ten", "su", "vo", "pel", "dra", "gon", "zu", "ni", "ber", "tal", "qui", "ox"];
const words: string[] = [];
for (let i = 0; i < 3000; i++) {
  let w = "";
  const n = 2 + Math.floor(rnd() * 3);
  for (let j = 0; j < n; j++) w += syl[Math.floor(rnd() * syl.length)];
  words.push(w);
}
const sentence = (n: number) => { const p: string[] = []; for (let i = 0; i < n; i++) p.push(words[Math.floor(rnd() * words.length)]); return p.join(" "); };
const docs: Doc[] = [];
for (let i = 0; i < 20000; i++) docs.push({ id: i, title: sentence(4), text: sentence(30), tag: syl[i % syl.length] });

const ms = new MiniSearch<Doc>({ fields: ["title", "text"], storeFields: ["title", "tag"], autoVacuum: false });
let t = Date.now();
ms.addAll(docs);
console.log("index", ms.documentCount, ms.termCount);
console.error("ms", Date.now() - t);

let acc = 0;
t = Date.now();
for (let i = 0; i < 2000; i++) { const r = ms.search(words[i % words.length] + " " + words[(i * 7) % words.length]); acc += r.length + (r.length ? r[0].id : 0); }
console.log("search", acc);
console.error("ms", Date.now() - t);

acc = 0;
t = Date.now();
for (let i = 0; i < 300; i++) { const r = ms.search(words[i].slice(0, 3), { prefix: true }); acc += r.length; }
console.log("prefix", acc);
console.error("ms", Date.now() - t);

acc = 0;
t = Date.now();
for (let i = 0; i < 100; i++) { const r = ms.search(words[i] + "x", { fuzzy: 0.2 }); acc += r.length; }
console.log("fuzzy", acc);
console.error("ms", Date.now() - t);

acc = 0;
t = Date.now();
for (let i = 0; i < 300; i++) { const r = ms.autoSuggest(words[i].slice(0, 4), { prefix: true }); acc += r.length; }
console.log("suggest", acc);
console.error("ms", Date.now() - t);

t = Date.now();
const json = JSON.stringify(ms);
const ms2 = MiniSearch.loadJSON(json, { fields: ["title", "text"], storeFields: ["title", "tag"], autoVacuum: false });
console.log("json", json.length, ms2.termCount);
console.error("ms", Date.now() - t);

t = Date.now();
for (let i = 0; i < 20000; i += 2) ms.discard(i);
acc = 0;
for (let i = 0; i < 500; i++) acc += ms.search(words[i]).length;
console.log("discard", ms.documentCount, acc);
console.error("ms", Date.now() - t);
