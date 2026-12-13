// Test regex object properties and identity: source, flags, each flag bit, reading/writing lastIndex; a literal evaluates to a new object each time.
function describe(re: RegExp): string {
  const on: string[] = [];
  if (re.global) on.push("global");
  if (re.ignoreCase) on.push("ignoreCase");
  if (re.multiline) on.push("multiline");
  if (re.dotAll) on.push("dotAll");
  if (re.unicode) on.push("unicode");
  if (re.sticky) on.push("sticky");
  if (re.hasIndices) on.push("hasIndices");
  return `/${re.source}/ flags=${re.flags === "" ? "(none)" : re.flags} [${on.join(",")}]`;
}

console.log(describe(/ab+c/));
console.log(describe(/^\/path\/(\d+)$/gi));
console.log(describe(/./msuy));
console.log(describe(/x/dg));
console.log(describe(new RegExp("\\bword\\b", "ig")));
console.log(/a/gimsuy.flags, /a/yusmig.flags, String(/a\/b/g), /[/]/.toString());

function fresh(): RegExp {
  return /\d/g;
}
const r1 = fresh();
const r2 = fresh();
r1.test("a1b2");
console.log(r1.lastIndex, r2.lastIndex, r1 === r2, r1 === r1, r1.source === r2.source);

const shared = /\d/g;
const alias = shared;
alias.test("a1b2");
console.log(shared.lastIndex, alias === shared);
shared.lastIndex = 0;
shared.lastIndex += 3;
shared.lastIndex++;
console.log(alias.lastIndex, shared.test("a1b2c3"), shared.lastIndex);

function countCalls(n: number): number {
  let hits = 0;
  for (let i = 0; i < n; i++) {
    const re = /a/g;
    if (re.test("a")) hits++;
  }
  return hits;
}
console.log(countCalls(5));
const outside = /a/g;
let hits = 0;
for (let i = 0; i < 5; i++) {
  if (outside.test("a")) hits++;
}
console.log(hits, outside.lastIndex);
let cur: RegExp = /first/;
console.log(cur.source);
cur = /second/i;
console.log(cur.source, cur.flags, typeof cur);
const maybe: RegExp | null = hits > 100 ? /never/ : null;
console.log(maybe === null, maybe?.source, maybe?.global);
