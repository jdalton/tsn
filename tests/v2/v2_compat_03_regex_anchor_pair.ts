// A `^` pattern with the u flag asked to start at lastIndex 1, between the halves of a surrogate pair: the match starts at the
// pair (index 0), as V8 does (tests/cases/rtperf_re_utf8_fuzz; the anchored fast path of d92ca75e6 answered "no match").
const s = "𝒳 Ωx";
for (const f of ["gu", "g", "yu", "gv", "u"]) {
  const re = new RegExp("^.", f);
  const out: string[] = [];
  for (const li of [0, 1, 2, 3]) {
    re.lastIndex = li;
    const m = re.exec(s);
    out.push(m === null ? "-" + re.lastIndex : m.index + "," + re.lastIndex + "," + m[0].length);
  }
  console.log(f, out.join(" "));
}
const lone = "\uD835x";
const r2 = /^./gu; r2.lastIndex = 1; console.log(r2.exec(lone), r2.lastIndex);
const r3 = /^\uD835/gu; r3.lastIndex = 1; console.log(r3.exec(s) === null, r3.lastIndex);
