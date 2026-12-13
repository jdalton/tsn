// Test destructuring while iterating matchAll: parse key=value parameter strings where values may be quoted.
interface Pair {
  key: string;
  value: string;
  quoted: boolean;
}

function parseArgs(line: string): Pair[] {
  const out: Pair[] = [];
  for (const [whole, key, dq, bare = ""] of line.matchAll(/(\w+)=(?:"([^"]*)"|(\S*))/g)) {
    const quoted = whole.endsWith('"');
    out.push({ key, value: quoted ? (dq ?? "") : bare, quoted });
  }
  return out;
}

const line = `name="Zhang San" age=41 city=Hangzhou note="likes  regex" empty= flag="" last=x`;
const pairs = parseArgs(line);
console.log(pairs.length);
for (const p of pairs) {
  console.log(p.key, "[" + p.value + "]", p.quoted);
}

// Destructure the whole match and each group together (when all participate in the match).
for (const [all, h, mnt, sec] of "at 08:30:15 and 23:59:59".matchAll(/(\d\d):(\d\d):(\d\d)/g)) {
  console.log(all, Number(h) * 3600 + Number(mnt) * 60 + Number(sec));
}
const first = /(\d+)x(\d+)/.exec("size 1920x1080 px");
if (first) {
  const [, w, h] = first;
  console.log(Number(w) * Number(h), first.slice(1).join("*"), first.join("|"));
}
const ms = [..."a1 b22 c333".matchAll(/([a-z])(\d+)/g)];
console.log(ms.map((m) => m[1] + m[2].length).join(","), ms.length, ms[2].index);
