const RAW = [String.raw`\r?\n`, String.raw`[^\r\n]`, String.raw`[^ \t\r\n]`, String.raw`[ \t]`] as const;
const ESC = [String.raw`(?:\\r)?\\n`, String.raw`(?:[^\\"\r\n]|\\[^nr\r\n])`, "x", " "] as const;
const PAIR: [number, string] = [7, "seven"];

function rule(start: string, nl: string, ch: string, first: string, space: string, sequenceItem = false): string {
  return `${start}|${nl}|${ch}|${first}|${space}|${sequenceItem ? "seq" : "map"}`;
}
function mixed(a: number, b: string, c: boolean, d?: string): string {
  return `${a}:${b}:${c}:${d ?? "none"}`;
}

const rules = [
  { re: rule("^", ...RAW), keep: true },
  { re: rule("^", ...RAW, true), keep: true },
  { re: rule("(?<=x)", ...ESC), keep: false },
  { re: rule("(?<=x)", ...ESC, true), keep: false },
];
for (const r of rules) console.log(r.re, r.keep);
console.log(mixed(...PAIR, true));
console.log(mixed(...PAIR, false, "d"));
let n = 0;
const next = (): boolean => { n++; return n % 2 === 0; };
console.log(mixed(...PAIR, next()), mixed(...PAIR, next(), String(n)));
