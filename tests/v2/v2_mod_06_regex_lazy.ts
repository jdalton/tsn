export {};
// A RegExp is compiled at its first match; creating it checks its syntax (the errors are thrown where Node throws them).
function attempt(f: () => unknown): string {
  try {
    return "ok " + String(f());
  } catch (e) {
    return (e as Error).name + ": " + (e as Error).message;
  }
}
const bad: [string, string][] = [
  ["(", ""], [")", ""], ["[b-a]", ""], ["[b-a]", "i"], ["[z-a]", "u"], ["a**", ""], ["*", ""], ["\\p{Nope}", "u"], 
  ["\\p{Script=Nope}", "u"], ["(?<a>x)(?<a>y)", ""], ["\\k<n>(?<m>x)", ""], ["[a", ""], ["\\", ""], ["a{2,1}", ""], ["(?<1>x)", ""],
];
for (const [p, f] of bad) console.log(JSON.stringify(p), f, attempt(() => new RegExp(p, f)), "/", attempt(() => new RegExp(p, f)));
const good: [string, string, string][] = [
  ["[\\d-z]+", "", "1-z2"], ["[\\p{L}\\p{N}]+", "u", "…héllo42 x"], ["[\\p{L}\\p{N}]+", "ui", "…HÉLLO42 x"], ["\\P{L}+", "u", "ab12cd"], ["[^\\p{Lu}a-c]+", "u", "Aabcdef"],
  ["[^\\p{Lu}a-c]+", "iu", "Aabcdef"], ["[\\s\\p{P}\\p{S}一-龥]+", "u", "a、中文 +b"], ["(?<y>\\d{4})-(?<m>\\d\\d)", "d", "on 2026-12"], ["[a-z0-9+\\-.]*:", "i", "HTTP://x"],
  ["[^a]", "", "ab"], ["[]", "", "x"], ["[^]+", "", "x\ny"], ["(a)|b", "y", "b"], ["\\p{Script=Han}+", "u", "x漢字"], ["[\\p{Emoji}--[0-9]]+", "v", "1😀2"], ["(?:(a+)+){2,3}?x", "", "aaax"],
];
const made = good.map(([p, f]) => new RegExp(p, f));
for (let i = 0; i < 50; i++) JSON.stringify({ filler: "x".repeat(i), made: made.length });
console.log(made.map((r) => r.source + "|" + r.flags + "|" + r.lastIndex).join("\n"));
made.forEach((r, i) => {
  const m = r.exec(good[i][2]);
  console.log(r.source, JSON.stringify(m), JSON.stringify(m?.groups ?? null), m?.index, r.lastIndex);
});
// every way a match can start, on a fresh RegExp each
console.log("a1b22".split(/\d+/), "a1b22".replace(/(?<n>\d)+/g, "<$<n>>"), "a1b22".search(/\d\d/), [..."a1b22".matchAll(/([a-z])(\d)/g)].map((m) => m[1] + m[2] + m.index));
console.log("a1b22".match(/\d/g), "a1b22".replaceAll(/[a-z]/g, (c) => c.toUpperCase()), /b(?=2)/.test("a1b22"), "x-y".match(/(?<l>\w)-(?<r>\w)/)!.groups!.r);
// a copy shares the code, other flags make another; lastIndex before the first match
const base = /o(.)/;
const copy = new RegExp(base), glob = new RegExp(base, "g"), stick = new RegExp(base, "y");
glob.lastIndex = 2;
stick.lastIndex = 1;
console.log(glob.exec("fooxoz")?.[1], glob.lastIndex, stick.test("fooxoz"), stick.lastIndex, copy.exec("fooxoz")?.[1], base.test("f"));
console.log(String(new RegExp("/")), new RegExp("\n").source, new RegExp("").source, String(/a/gi), [/x/y]);
