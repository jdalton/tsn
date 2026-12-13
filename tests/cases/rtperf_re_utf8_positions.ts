// Regexes on non-ASCII subject strings: lastIndex / index are counted in UTF-16 code units; surrogate pairs, the u flag, y / g, empty matches, replace / split / match / matchAll / search.
// After the engine runs directly on UTF-8, the positions must match Node one by one (rt/tsn_regex.h).
const emoji = "😀"; // One surrogate pair.
const s1 = "aé" + emoji + "b😀c€d" + emoji + emoji + "z";
const long = ("xé<" + emoji + "y").repeat(70); // More than 256 bytes: uses the landmark table.

function showExec(re: RegExp, s: string, max: number): void {
  const out: string[] = [];
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(s)) !== null && k < max) {
    out.push(m.index + ":" + JSON.stringify(m[0]) + "@" + re.lastIndex);
    if (m[0].length === 0) re.lastIndex++;
    k++;
  }
  console.log(re.source, re.flags, out.join(" "));
}

showExec(/./g, s1, 40);
showExec(/./gu, s1, 40);
showExec(/[^a-z]/g, s1, 40);
showExec(/[^a-z]/gu, s1, 40);
showExec(/\uDE00/g, s1, 10);
showExec(/\uD83D/g, s1, 10);
showExec(/(?:)/g, s1, 40);
showExec(/(?:)/gu, s1, 40);
showExec(/é|€/g, s1, 10);
showExec(/(?<=😀)./g, s1, 10);
showExec(/(?<=😀)./gu, s1, 10);
showExec(/(?<=\uDE00)./g, s1, 10);
showExec(/\b\w/g, s1, 10);
showExec(/(.)\1/g, "ééaa😀😀bb", 10);
showExec(/É/gi, s1, 10);

// Set lastIndex manually to every position (including the middle of a surrogate pair) and then test / exec.
for (const flags of ["g", "y", "gu", "yu"]) {
  const re = new RegExp("[b😀€]", flags);
  const r: string[] = [];
  for (let k = 0; k <= s1.length + 1; k++) {
    re.lastIndex = k;
    const m = re.exec(s1);
    r.push(m === null ? "-" + re.lastIndex : m.index + "/" + re.lastIndex);
  }
  console.log(flags, r.join(" "));
}
for (const flags of ["g", "y", "gu", "yu"]) {
  const re = new RegExp(".", flags);
  const r: string[] = [];
  for (let k = 0; k <= s1.length; k++) {
    re.lastIndex = k;
    const ok = re.test(s1);
    r.push(ok ? "" + re.lastIndex : "x");
  }
  console.log("dot", flags, r.join(" "));
}

// Repeatedly lastIndex = k; test on a long string (entities' usage).
{
  const re = /[<😀]/g;
  let n = 0, sum = 0;
  re.lastIndex = 0;
  while (re.test(long)) { n++; sum += re.lastIndex; }
  console.log("long g", n, sum);
  const ru = /[<😀]/gu;
  n = 0; sum = 0;
  while (ru.test(long)) { n++; sum += ru.lastIndex; }
  console.log("long gu", n, sum);
  const re2 = /y/y;
  let hits = 0;
  for (let k = 0; k < long.length; k++) { re2.lastIndex = k; if (re2.test(long)) hits += k; }
  console.log("long y", hits);
}

// The positions and contents of groups.
{
  const m = /(é)(\uD83D)?(.)(c€)/.exec(s1);
  if (m) console.log(m.index, JSON.stringify(m[1]), JSON.stringify(m[2]), JSON.stringify(m[3]), JSON.stringify(m[4]));
  const m2 = /(\uDE00)(b)/.exec(s1);
  if (m2) console.log(m2.index, JSON.stringify(m2[1]).length, m2[2], m2[0].length);
}

// replace / split / match / matchAll / search
console.log(s1.replace(/./g, (c: string, i: number) => "[" + i + "]"));
console.log(s1.replace(/./gu, (c: string, i: number) => "[" + i + ":" + c.length + "]"));
console.log(s1.replace(/\uDE00/g, "#"));
console.log(s1.replace(/(é)|(€)/g, "<$1$2>$`|"));
console.log(s1.replace(/(?:)/g, "-"));
console.log(s1.replace(/(?:)/gu, "-"));
console.log(JSON.stringify(s1.split(/(?:)/)));
console.log(JSON.stringify(s1.split(/(?:)/u)));
console.log(JSON.stringify(s1.split(/(😀)/)));
console.log(JSON.stringify(s1.split(/\uD83D/)).length);
{ const mm = s1.match(/[^\x00-\x7f]/g); console.log(mm ? mm.join("|") : "null"); }
{ const mm = s1.match(/[^\x00-\x7f]/gu); console.log(mm ? mm.map(x => x.length).join("|") : "null"); }
console.log([...s1.matchAll(/(é|😀)/g)].map(m => m.index).join(","));
console.log([...long.matchAll(/</g)].map(m => m.index).slice(60).join(","));
console.log(s1.search(/c/), s1.search(/\uDE00/), long.search(/y/), long.search(/zz/));
console.log(long.replace(/</g, "&lt;").length, long.split(/y/).length);
console.log(JSON.stringify("üé".replace(/é/y, "E")), JSON.stringify("é𝒳é".split(/(?=é)/)));
