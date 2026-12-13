// w-v2v1 2.9: pre-allocated cap=4 (tsn2_new_arr4) for local `[]` that gets pushed to in the same function.
// Tests length=0 when never pushed, single push, growth past 4, elements kind transitions (i32 -> double -> string/object),
// holes via length/index assignment, GC stress, and overridden Array.prototype.push.

function buildMaybe(n: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) out.push(i * 2);
  return out;
}

function buildMixed(flag: boolean): unknown[] {
  const out: unknown[] = [];
  if (flag) {
    out.push(1);
    out.push(2.5);
    out.push("three");
    out.push({ k: 4 });
    out.push(5);
    out.push(null);
  }
  return out;
}

function buildStrings(s: string): string[] {
  const parts: string[] = [];
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    if (s.charCodeAt(i) === 46) {
      parts.push(s.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(s.slice(start));
  return parts;
}

const e0 = buildMaybe(0);
const e1 = buildMaybe(1);
const e4 = buildMaybe(4);
const e9 = buildMaybe(9);
console.log("num:", e0.length, e0.join(","), "|", e1.join(","), "|", e4.join(","), "|", e9.join(","));
console.log("emptyIdx:", 0 in e0, e0[0], JSON.stringify(e0), Object.keys(e0).length);

const m0 = buildMixed(false);
const m1 = buildMixed(true);
console.log("mixed:", m0.length, JSON.stringify(m0), "|", m1.length, JSON.stringify(m1));

// Exercise GC allocation + push of short-lived arrays (parseKey pattern)
let totalLen = 0;
for (let r = 0; r < 500; r++) {
  const ks = buildStrings(r % 5 === 0 ? "a.b.c.d.e" : "single_key");
  totalLen += ks.length + ks[0].length;
}
console.log("strings:", totalLen, buildStrings("x.y.z").join("/"), buildStrings("one").join("/"));

// Sparse / holes on a pre-sized empty array
function buildSparse(doPush: boolean): number[] {
  const a: number[] = [];
  if (doPush) a.push(7);
  a.length = 3;
  return a;
}
const sp0 = buildSparse(false);
const sp1 = buildSparse(true);
console.log("sparse:", sp0.length, 0 in sp0, 1 in sp0, "|", sp1.length, 0 in sp1, 1 in sp1, sp1[0]);

// Own-property push override on an array that also uses push
function buildWithOwnPush(): string {
  const a: number[] = [];
  let calls = 0;
  a.push = function (...xs: number[]) {
    calls += xs.length;
    return Array.prototype.push.apply(this, xs);
  };
  a.push(10);
  a.push(20, 30);
  return calls + ":" + a.join(",");
}
console.log("ownPush:", buildWithOwnPush());
