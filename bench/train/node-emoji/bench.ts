// node-emoji: emoji lookup tables: get / find / search / emojify / unemojify / strip / replace over generated text.
import * as emoji from "node-emoji";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const names = ["smile", "heart", "coffee", "fire", "rocket", "tada", "thumbsup", "dog", "cat", "pizza", "sunny", "star", "apple", "bug", "zap", "notaname"];
let h = 1, acc = 0;
for (let i = 0; i < 5000; i++) {
  let s = ""; for (let j = 0, n = 2 + rnd(6); j < n; j++) s += (rnd(2) ? ":" + names[rnd(16)] + ":" : "word" + rnd(9)) + " ";
  const e = emoji.emojify(s), u = emoji.unemojify(e), st = emoji.strip(e); acc += e.length + u.length + st.length; h = hash(h, e + u + st + emoji.replace(e, (em: any) => em.key, { preserveSpaces: true }));
  const n = names[rnd(16)]; h = hash(h, String(emoji.get(n)) + String(emoji.find(n)?.emoji) + emoji.search(n.slice(0, 3)).map((x: any) => x.name).slice(0, 3).join(",") + String(emoji.has(n)) + String(emoji.which(emoji.get("coffee") as string)));
}
console.log("acc", acc, "hash", h);
