// Tests toUpperCase: normalize status codes and owner names, and count the fields that changed after conversion.
interface Status {
  code: string;
  owner: string;
  hits: number;
}

const statuses: Status[] = [
  { code: "ok", owner: "li", hits: 12 },
  { code: "retry", owner: "wang", hits: 3 },
  { code: "failed", owner: "zhao", hits: 7 },
  { code: "OK", owner: "chen", hits: 1 },
  { code: "timeout", owner: "sun", hits: 5 },
  { code: "Failed", owner: "li", hits: 2 },
];

const codes: string[] = [];
const tokens: string[] = [];
let changed = 0;
let hits = 0;
for (let i = 0; i < statuses.length; i++) {
  const s = statuses[i];
  const up = s.code.toUpperCase();
  if (up !== s.code) {
    changed++;
  }
  codes.push(up);
  tokens.push(up + "_" + s.owner.toUpperCase() + "_" + s.hits);
  hits += s.hits;
}
const joined = tokens.join("|");
const counts: string[] = [];
for (let i = 0; i < codes.length; i++) {
  let n = 0;
  for (let j = 0; j < codes.length; j++) {
    if (codes[j] === codes[i]) {
      n++;
    }
  }
  counts.push(codes[i] + "x" + n);
}
console.log("fields", statuses.length, "changed", changed, "hits", hits);
console.log("tokens", joined);
console.log("counts", counts.join(","), "unique", "OK,RETRY,FAILED,TIMEOUT".toUpperCase());
console.log("len", joined.length, "mixed", "aBc-123".toUpperCase(), "empty", "".toUpperCase() === "");
