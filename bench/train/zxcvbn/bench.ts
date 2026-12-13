// zxcvbn: password strength estimation over generated passwords (dictionary, keyboard patterns, dates, repeats, sequences, l33t).
import zxcvbn from "zxcvbn";
let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const base = ["password", "monkey", "dragon", "qwerty", "letmein", "sunshine", "princess", "football", "shadow", "master", "hello", "welcome", "admin", "love", "baseball"];
const pats = ["qwertyuiop", "asdfgh", "12345678", "zxcvbn", "abcdef", "aaaaaa", "1qaz2wsx"];
function pw(): string { const r = rnd(8); let s = ""; if (r == 0) s = base[rnd(15)]; else if (r == 1) s = base[rnd(15)] + rnd(100); else if (r == 2) s = pats[rnd(7)]; else if (r == 3) s = base[rnd(15)].replace(/a/g, "4").replace(/e/g, "3").replace(/o/g, "0"); else if (r == 4) s = String(1970 + rnd(50)) + base[rnd(15)]; else if (r == 5) s = base[rnd(15)] + base[rnd(15)] + "!"; else { for (let i = 0, n = 6 + rnd(10); i < n; i++) s += String.fromCharCode(33 + rnd(90)); } return rnd(4) == 0 ? s[0].toUpperCase() + s.slice(1) : s; }
let h = 1, acc = 0, sc = [0, 0, 0, 0, 0];
for (let i = 0; i < 2500; i++) {
  const p = pw(), r = zxcvbn(p, rnd(5) == 0 ? ["alice", "acme"] : []);
  sc[r.score]++; acc += r.sequence.length; h = hash(h, p + r.guesses_log10.toFixed(6) + r.crack_times_display.offline_fast_hashing_1e10_per_second + r.feedback.warning + r.sequence.map((m: any) => m.pattern).join(","));
}
console.log("acc", acc, "scores", sc.join(","), "hash", h);
