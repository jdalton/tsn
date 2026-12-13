// Tests for Batch 1 (REPORT-v2bunrow 2.14):
// A1: compiled-matcher f8 global replace + 1-byte stack buffer (empty match, $1/$&/$$/$`/$'/named/fn/S2/u/y/long)
// A2: Array.prototype.join 2-pass direct fast path (empty, 1-elem, sparse, proto element, custom toString, wide S2, rope, cycles)
// B:  tsn2_cat_n all-S1 fast path + tsn2_cat2(str, num)/(num, str) + tsn2_numfmt 2-digit table (-0, decimals, sci, NaN, Inf, large ints, S2)
export {};

// ---- A1: compiled RegExp global/non-global replace edge cases ----
{
  // Global with multiple matches + $&, $1, $$, $`, $', $0, $01, $9, trailing $
  const s = "a.b*c+d?e[f]";
  console.log("re1:", s.replace(/[.*+?[\]]/g, "\\$&"));
  console.log("re2:", "foo12bar34baz".replace(/([a-z]+)(\d+)/g, "[$2:$1:$0:$01:$9:$$:$]"));
  console.log("re3:", "abc".replace(/b/g, "<$`|$&|$'>"));
  // Empty-string matches advancing lastIndex (including start and end of string)
  console.log("re4:", "ab".replace(/(?:)/g, "-"));
  console.log("re5:", "".replace(/(?:)/g, "X"));
  console.log("re6:", "a1b".replace(/\d*/g, "[$&]"));
  // Global lastIndex reset even when starting non-zero
  const rg = /a/g;
  rg.lastIndex = 5;
  console.log("re7:", "abaca".replace(rg, "A"), rg.lastIndex);
  // Non-global replace (only first match)
  console.log("re8:", "aaa".replace(/a/, "X"));
  // Long result exceeding 512-byte stack buffer (spills to heap)
  const big = "x,".repeat(200);
  const bigRep = big.replace(/,/g, "::::");
  console.log("re9:", bigRep.length, bigRep.slice(0, 15), bigRep.slice(-15));
  // Named capture group ($<name>)
  console.log("re10:", "2026-12".replace(/(?<y>\d{4})-(?<m>\d{2})/g, "$<m>/$<y>"));
  // Function replacer
  console.log("re11:", "a1b2c3".replace(/([a-z])(\d)/g, (m, c, d) => c.toUpperCase() + (Number(d) * 10)));
  // Wide S2 subject and wide S2 replacement
  console.log("re12:", "café—😀—café".replace(/café/g, "TEA"));
  console.log("re13:", "a-b-c".replace(/-/g, "—😀—"));
  // Unicode /u flag (both 1-byte and surrogate pairs)
  console.log("re14:", "a1b2".replace(/\d/gu, "#"));
  console.log("re15:", "😀a😀".replace(/(?:)/gu, "|"));
  // Sticky /y and /gy flags
  const ry = /a/y;
  ry.lastIndex = 1;
  console.log("re16:", "baab".replace(ry, "X"), ry.lastIndex);
  const rgy = /a/gy;
  rgy.lastIndex = 0;
  console.log("re17:", "aabaa".replace(rgy, "X"), rgy.lastIndex);
  // Substring subject + rope replacement
  const sub = ("prefix_" + "a-b-c-d" + "_suffix").slice(7, 14);
  const ropeRep = "1234567890" + "abcdefghij";
  console.log("re18:", sub.replace(/-/g, ropeRep));
}

// ---- A2: Array.prototype.join edge cases ----
{
  console.log("j1:", [].join("-"));
  console.log("j2:", ["only"].join("-"));
  console.log("j3:", [null].join("-"), [undefined].join("-"), [ , ].join("-"));
  console.log("j4:", ["a", "b", "c"].join());
  console.log("j5:", ["a", "b", "c"].join(""));
  console.log("j6:", ["a", null, undefined, , "e"].join("-"));
  // Rope and substring elements + rope separator
  const r1 = "0123456789" + "abcdefghij";
  const sub1 = r1.slice(5, 15);
  const rsep = "<<<" + ">>>" + "1234567890";
  console.log("j7:", [r1, sub1, "end"].join(rsep));
  // Wide S2 element and wide S2 separator
  console.log("j8:", ["café", "😀", "ok"].join("-"));
  console.log("j9:", ["a", "b", "c"].join("—"));
  // Custom toString on element and on separator (including mutating array length during sep.toString)
  let calls = 0;
  const custom = { toString() { calls++; return "C" + calls; } };
  console.log("j10:", ["a", custom, 42, true].join(":"), calls);
  const mut = ["p", "q"];
  console.log("j11:", mut.join({ toString() { mut.push("r"); return "/"; } } as any), mut.length);
  // Sparse array with prototype element
  Object.defineProperty(Array.prototype, 1, { value: "PROTO", configurable: true, writable: true });
  try {
    console.log("j12:", ["a", , "c"].join("-"));
    const oneHole: any[] = [];
    oneHole.length = 1;
    Object.defineProperty(Array.prototype, 0, { value: "P0", configurable: true, writable: true });
    try {
      console.log("j13:", oneHole.join("-"));
    } finally {
      delete (Array.prototype as any)[0];
    }
  } finally {
    delete (Array.prototype as any)[1];
  }
  // Array-like
  console.log("j14:", Array.prototype.join.call({ 0: "x", 1: "y", length: 2 }, "|"));
}

// ---- B: tsn2_cat_n all-S1 fast path + tsn2_cat2 + tsn2_numfmt ----
{
  // All-S1 template literals (various arities, empty parts, >256 long part, wide S2 part, ropes)
  const p = (a: string, b: string, c: string, d: string) => `Invalid ${a}: Expected (${b}) but received ${c} [${d}]`;
  console.log("c1:", p("type", "string", "number", "ok"));
  console.log("c2:", `${""}${""}${""}`);
  const longPart = "L".repeat(300);
  console.log("c3:", `head:${longPart}:tail`.length);
  console.log("c4:", `wide:${"café😀"}:end`);
  const ropePart = "aaaaaaaaaa" + "bbbbbbbbbb";
  console.log("c5:", `rope:${ropePart}:end`);

  // tsn2_cat2(str, num) and (num, str) + tsn2_numfmt edge cases
  const nums: number[] = [
    0, -0, 1, 9, 10, 42, 99, 100, 105, 999, 1000, 1009, 9999,
    10000, 12345, 99999, 100000, 123456789, 9007199254740991, -1, -42, -1005, -9007199254740991,
    0.5, -0.5, 3.14, 12.25, 1e-7, 1e21, -1e21, NaN, Infinity, -Infinity,
  ];
  const outL: string[] = [];
  const outR: string[] = [];
  const outT: string[] = [];
  for (let i = 0; i < nums.length; i++) {
    const x: any = nums[i];
    outL.push("k" + x);
    outR.push(x + "k");
    outT.push(`[${x}]`);
  }
  console.log("n1:", outL.join(","));
  console.log("n2:", outR.join(","));
  console.log("n3:", outT.join(","));
  // Wide S2 + number and long string + number
  const nval: any = 12345;
  console.log("n4:", "café" + nval, nval + "😀");
  console.log("n5:", (longPart + nval).length, (nval + longPart).length);
}
