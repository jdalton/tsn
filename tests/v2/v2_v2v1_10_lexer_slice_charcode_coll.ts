// w-v2v1 2.11: short 1-byte substring cache (tsn2_str1_sub), tsn2p_trunc_idx charCodeAt fast path,
// non-heap / boxed-number slot & field store wb/kind elision, w<=8 alloc & tsn2_new_obj0,
// tsn2_coll_find probe-0 fast path, ArrMaybe integer-index ArrGet/ArrSet, and tsn2_findw_tail SSE2 indexOf.

// 1. Short 1-byte substring cache (lengths 0..24, Latin-1, S2 wide, Map/Set/object keys, GC churn)
const htmlSrc =
  "<div class=\"row r1\" id=\"main_content_1\" data-kind=\"item\" title=\"hello\xE9world\"><span class=\"bold\">text</span><br/></div>";

function lexSlices(src: string, rounds: number): string {
  const counts = new Map<string, number>();
  const seen = new Set<string>();
  let bags: Record<string, string>[] = [];
  for (let r = 0; r < rounds; r++) {
    // Exercise empty `{}` outside and inside loops + literal slack growth (>4 keys)
    const bag: Record<string, string> = {};
    // Exercise lengths: 0, 1, 2, 3, 4, 5, 7, 8, 12, 14, 15, 16, 20
    const spans: [number, number][] = [
      [5, 5],       // 0
      [0, 1],       // 1 ("<")
      [40, 42],     // 2 ("data".slice(0,2) / etc.)
      [1, 4],       // 3 ("div")
      [83, 87],     // 4 ("span" / "bold")
      [5, 10],      // 5 ("class")
      [12, 18],     // 6 ("row r1")
      [20, 22],     // 2 ("id")
      [24, 38],     // 14 ("main_content_1")
      [40, 49],     // 9 ("data-kind")
      [57, 62],     // 5 ("title")
      [64, 75],     // 11 ("hello\xE9world", Latin-1 <= 0xFF)
      [1, 16],      // 15 (max cached len)
      [1, 17],      // 16 (TSN2_SLICE_MIN)
      [1, 22],      // 21 (> 16)
    ];
    for (let i = 0; i < spans.length; i++) {
      const a = spans[i][0];
      const b = spans[i][1];
      const tok = src.slice(a, b);
      seen.add(tok);
      counts.set(tok, (counts.get(tok) ?? 0) + 1);
      if (tok.length >= 2 && tok.length <= 14) {
        if (!Object.hasOwn(bag, tok)) bag[tok] = tok + ":" + r;
      }
    }
    if (r % 7 === 0) bags = [bag];
    else bags.push(bag);
  }
  const summary: string[] = [];
  for (const [k, v] of counts.entries()) {
    summary.push(`${k.length}:${k}=${v}`);
  }
  return `${seen.size}|${bags.length}|${Object.keys(bags[bags.length - 1]).length}|${summary.join(",")}`;
}
console.log("lexSlices:", lexSlices(htmlSrc, 25));

// Wide S2 slices must preserve UTF-16 units and never collide with S1 slices of same byte prefix
const wideSrc = "a\u0100b_div_class_αβγ_😀_end";
const wideOut: string[] = [];
for (let len = 0; len <= 18; len++) {
  const sub = wideSrc.slice(1, 1 + len);
  wideOut.push(`${sub.length}:${sub.length ? sub.charCodeAt(0) : -1}:${sub.length > 1 ? sub.charCodeAt(sub.length - 1) : -1}`);
}
console.log("wideSlices:", wideOut.join("|"));

// Near-collision strings of lengths 2..15 differing only at first, middle, or last byte, or length
const nearBase = "abcdefghijklmnop_abXdefghijklmnop_abcdefghijklmnoZ";
const nearSet = new Set<string>();
for (let i = 0; i < nearBase.length; i++) {
  for (let len = 2; len <= 15 && i + len <= nearBase.length; len++) {
    nearSet.add(nearBase.substring(i, i + len));
  }
}
let nearOk = true;
for (let i = 0; i < nearBase.length; i++) {
  for (let len = 2; len <= 15 && i + len <= nearBase.length; len++) {
    const expected = Array.from(nearBase).slice(i, i + len).join("");
    const got = nearBase.slice(i, i + len);
    if (got !== expected || !nearSet.has(got)) nearOk = false;
  }
}
console.log("nearCollisions:", nearOk, nearSet.size);

// 2. charCodeAt truncation (fast loop & non-loop: S1, S2, empty, rope, slice, special doubles)
function charCodesLoop(s: string, idxs: number[]): string {
  const out: string[] = [];
  for (let i = 0; i < idxs.length; i++) {
    const c = s.charCodeAt(idxs[i]);
    out.push(Number.isNaN(c) ? "NaN" : String(c));
  }
  return out.join(",");
}

function charCodeOnce(s: string, k: number): string {
  const c = s.charCodeAt(k);
  return Number.isNaN(c) ? "NaN" : String(c);
}

const ccIdxs = [
  0, -0, 0.1, 0.999, 1, 1.7, 2, 3.99, 4, 5,
  -0.0001, -0.5, -0.999999999999, -1, -1.0001, -1.5, -100,
  NaN, Infinity, -Infinity, 4294967295, 4294967296, 9223372036854775808, -9223372036854775808, 1e30,
];

function makeUnflatRope(a: string, b: string): string {
  return a + "_middle_123456_" + b;
}

const ccTargets: [string, string][] = [
  ["empty", ""],
  ["s1", "Az\xE9!"],
  ["s2", "Aα中Z"],
  ["slice1", "0123456789abcdefghijklmnopqrstuvwxyz".slice(5, 25)],
  ["ropeUnflat", makeUnflatRope("left01", "right02")],
];
for (const [label, str] of ccTargets) {
  const loopRes = charCodesLoop(str, ccIdxs);
  const onceRes = ccIdxs.map((k) => charCodeOnce(str, k)).join(",");
  if (loopRes !== onceRes) throw new Error(`charCodeAt loop vs once mismatch on ${label}: ${loopRes} !== ${onceRes}`);
  console.log(`cc_${label}:`, loopRes);
}

// Fast-loop shadow-indexed charCodeAt scan
function scanAsciiSum(s: string): number {
  let sum = 0;
  for (let i = 0; i < s.length; i++) {
    sum = (sum * 31 + s.charCodeAt(i)) | 0;
  }
  return sum;
}
console.log("scanSum:", scanAsciiSum(htmlSrc), scanAsciiSum(wideSrc), scanAsciiSum(makeUnflatRope("hello", "world")));

// 3. Class field & shape-slot stores: non-heap / boxed-number wb & kind elision + kind transition + young-to-old wb
class MiniScanner {
  index = 0;
  sectionStart = -1;
  state = 1;
  flag = false;
  tag: string | null = null;
  dynamicKind: unknown = 0;

  step(src: string, n: number): number {
    for (let i = 0; i < n; i++) {
      this.index = this.index + 1;
      this.sectionStart = i - 1;
      this.state = (this.state * 3 + i) & 15;
      this.flag = (i & 1) === 0;
      if (i === (n >> 1)) {
        // Store young heap string into potentially-old instance -> requires wb!
        this.tag = src.slice(1, 4) + "_" + i;
      }
    }
    return this.index + this.sectionStart + this.state + (this.flag ? 100 : 0);
  }

  breakKind(v: unknown): unknown {
    this.dynamicKind = v;
    return this.dynamicKind;
  }
}

const sc = new MiniScanner();
const sc1 = sc.step(htmlSrc, 60);
// Break kinded number slot on a second instance & on existing instance
const scB = new MiniScanner();
scB.dynamicKind = 42;
const beforeBreak = scB.dynamicKind;
const afterBreak = sc.breakKind("now_a_string_" + sc1);
const sc2 = sc.step(htmlSrc, 30);
console.log("scanner:", sc1, sc2, sc.tag, beforeBreak, afterBreak, sc.dynamicKind);

// Unescaped shape-guarded object stores (StoreSlot / SetGuard) with non-heap (including ConstStr & VTypeof) & heap values
function shapeStores(n: number, probe: unknown): string {
  // Pre-intern a heap string matching a typeof result to exercise interned == 2 pinned permanent strings too
  const dynKey = "func" + "tion";
  const dummy: Record<string, number> = {};
  dummy[dynKey] = 1;
  const o: { a: number; b: boolean; c: string | null; d: unknown; lit: string; ty: string } = {
    a: 0,
    b: false,
    c: null,
    d: undefined,
    lit: "init_const",
    ty: "undefined",
  };
  for (let i = 0; i < n; i++) {
    o.a = o.a + i;
    o.b = !o.b;
    o.lit = "loop_const_str";
    o.ty = typeof probe;
    if (i === n - 1) {
      o.c = "end_" + i;
      o.d = { nested: i };
    }
  }
  return `${o.a}|${o.b}|${o.c}|${(o.d as { nested: number }).nested}|${o.lit}|${o.ty}|${dummy[dynKey]}`;
}
console.log("shapeStores:", shapeStores(25, shapeStores));

// 4. Empty `{}` allocation (tsn2_new_obj0) + w=5..8 object allocations + literal slack growth
function emptyObjGrowth(): string {
  const list: Record<string, number>[] = [];
  for (let i = 0; i < 30; i++) {
    const obj: Record<string, number> = {};
    obj.k0 = i;
    obj.k1 = i + 1;
    obj.k2 = i + 2;
    obj.k3 = i + 3;
    if (i >= 10) {
      // Exceed initial cap=4 -> triggers literal slack growth for `{}` site!
      obj.k4 = i + 4;
      obj.k5 = i + 5;
      obj.k6 = i + 6;
    }
    list.push(obj);
  }
  const first = list[0];
  const last = list[list.length - 1];
  return `${first.k0},${first.k3},${first.k4 ?? -1}|${last.k0},${last.k4},${last.k6}`;
}
console.log("emptyObjGrowth:", emptyObjGrowth());

// 5. Map / Set tsn2_coll_find probe-0 fast path (collisions, tombstones with/without CPASS, -0, NaN, floats, ropes)
function testCollections(): string {
  const m = new Map<unknown, string>();
  // Populate enough string & int32 keys to cause index collisions & CPASS bits, then delete some
  const keys: string[] = [];
  for (let i = 0; i < 40; i++) {
    const k = "key_item_" + i;
    keys.push(k);
    m.set(k, "v" + i);
  }
  // Delete even keys (creates tombstones where CPASS was set, and zeroes where CPASS was clear)
  for (let i = 0; i < 40; i += 2) {
    if (!m.delete("key_item_" + i)) throw new Error(`failed delete ${i}`);
  }
  // Verify hits via fresh slices & ropes (different TsnStr2* pointers, uncomputed hashes!) and misses
  let hits = 0;
  let misses = 0;
  for (let i = 0; i < 50; i++) {
    const freshKey = ("prefix_key_item_" + i + "_suffix").slice(7, 7 + ("key_item_" + i).length);
    const v = m.get(freshKey);
    if (i < 40 && (i & 1) === 1) {
      if (v !== "v" + i || !m.has(freshKey)) throw new Error(`Map miss on live ${i}: ${String(v)}`);
      hits++;
    } else {
      if (v !== undefined || m.has(freshKey)) throw new Error(`Map hit on absent ${i}: ${String(v)}`);
      misses++;
    }
  }
  // Re-insert into tombstone slots
  for (let i = 0; i < 20; i += 2) {
    m.set("key_item_" + i, "re" + i);
  }

  // Number keys: +0 / -0 SameValueZero, negative int32, int32 bounds, >int32, floats, NaN, +-Infinity
  m.set(-0, "zero");
  if (m.get(0) !== "zero" || m.get(-0) !== "zero") throw new Error("-0/+0 mismatch");
  m.set(0, "zero2");
  const numKeys = [-2147483648, -1, 1, 42, 2147483647, 2147483648, -2147483649, 1.5, -0.5, NaN, Infinity, -Infinity];
  for (let i = 0; i < numKeys.length; i++) {
    m.set(numKeys[i], "n" + i);
  }
  for (let i = 0; i < numKeys.length; i++) {
    const k = Number.isNaN(numKeys[i]) ? Number("NaN") : numKeys[i];
    if (m.get(k) !== "n" + i) throw new Error(`numKey mismatch at ${i} (${String(k)})`);
  }
  if (m.get(999999) !== undefined || m.get(2.5) !== undefined) throw new Error("unexpected numKey hit");
  return `${hits},${misses},${m.get("key_item_4")},${m.get(0)},${m.get(-0)},${m.get(NaN)},${m.size}`;
}
console.log("collections:", testCollections());

// 6. IPred::ArrMaybe integer-index ArrGet / ArrSet (stack[stack.length - 1], writes, holes, OOB, null/undefined TypeError)
function arrMaybeReadWrite(stack: string[] | null | undefined, idx: number, writeVal?: string): string {
  if (writeVal !== undefined) {
    (stack as string[])[idx] = writeVal;
  }
  return String((stack as string[])[idx]);
}

function arrMaybeLoop(arr: (string | undefined)[] | null, n: number): string {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    out.push(String((arr as (string | undefined)[])[i]));
  }
  return out.join(",");
}

const stArr: string[] = ["html", "body", "div"];
console.log(
  "arrMaybe1:",
  arrMaybeReadWrite(stArr, stArr.length - 1),
  arrMaybeReadWrite(stArr, 1, "main"),
  arrMaybeReadWrite(stArr, 10), // OOB -> undefined
  stArr.join("/"),
);
const holeyMaybe: (string | undefined)[] = ["a", , "c"];
console.log("arrMaybeLoop:", arrMaybeLoop(holeyMaybe, 4));

let nullReadErr = false;
let undefWriteErr = false;
try {
  arrMaybeReadWrite(null, 0);
} catch (e) {
  nullReadErr = e instanceof TypeError;
}
try {
  arrMaybeReadWrite(undefined, 0, "x");
} catch (e) {
  undefWriteErr = e instanceof TypeError;
}
console.log("arrMaybeNullish:", nullReadErr, undefWriteErr);

// 7. 1-char & multi-char indexOf across S1 and S2 strings (lengths 0..80, every offset across 16B & 64B boundaries)
function testIndexOf(hay: string, needles: string[]): string {
  let acc = 0;
  let count = 0;
  for (const nd of needles) {
    for (let pos = 0; pos <= hay.length + 1; pos += 3) {
      const idx = hay.indexOf(nd, pos);
      acc = (acc * 131 + (idx + 2)) | 0;
      if (idx >= 0) count++;
    }
  }
  return `${acc}:${count}`;
}

const s1HayShort = "a&b;c&amp;d"; // < 16B
const s1Hay16 = "0123456789abcde&"; // == 16B
const s1HayMed = "0123456789abcdef_entity_&lt;_and_&gt;_end!"; // 17..63B
const s1HayLong = "prefix_0123456789abcdef_0123456789abcdef_0123456789abcdef_mid_&quot;_tail_;_end"; // > 64B
const s2HayShort = "α&β;γ&amp;δ"; // < 16B S2
const s2HayMed = "Café_0123456789_&copy;_αβγδεζηθ_&reg;_end"; // 17..63B S2
const s2HayLong = "Café_0123456789abcdef_0123456789abcdef_0123456789abcdef_&mdash;_Ω_;&euro;_tail"; // > 64B S2

console.log(
  "indexOfS1:",
  testIndexOf(s1HayShort, ["&", ";", "&amp;", "z"]),
  testIndexOf(s1Hay16, ["&", "0", "z", "de&"]),
  testIndexOf(s1HayMed, ["&", ";", "&gt;", "!", "none"]),
  testIndexOf(s1HayLong, ["&", ";", "&quot;", "_end", "missing"]),
);
console.log(
  "indexOfS2:",
  testIndexOf(s2HayShort, ["&", ";", "γ", "&amp;", "Ω"]),
  testIndexOf(s2HayMed, ["&", ";", "é", "&copy;", "Ω"]),
  testIndexOf(s2HayLong, ["&", ";", "Ω", "&euro;", "missing"]),
);
