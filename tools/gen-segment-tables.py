#!/usr/bin/env python3
# Generate rt/tsn_segment_tables.h: the code-point property table used by Intl.Segmenter (rt/tsn_segment.h).
# Usage: tools/gen-segment-tables.py <UCD dir> > rt/tsn_segment_tables.h
# The UCD dir must contain (Unicode 17.0.0, same as the ICU 78 shipped with Node 24):
#   auxiliary/GraphemeBreakProperty.txt, auxiliary/WordBreakProperty.txt, emoji/emoji-data.txt,
#   DerivedCoreProperties.txt, Scripts.txt, LineBreak.txt, PropList.txt (files may also be placed directly in the dir)
# One 32-bit value per code point:
#   bits 0-3  Grapheme_Cluster_Break    bits 4-8  Word_Break    bit 9  Extended_Pictographic
#   bits 10-11 InCB (1 Linker, 2 Consonant, 3 Extend)
#   bit 12   chars for which ICU segmentation must consult the dictionary (Han, Hiragana, Word_Break=Katakana, Line_Break=SA)
#   bit 13   Hangul syllables (U+AC00..U+D7A3)   bit 14  Ideographic
#   bit 15   Script=Han  bit 16  Script=Hiragana  bit 17  Line_Break=SA (Complex_Context)
import os, sys

D = sys.argv[1]
def path(name):
    for p in (os.path.join(D, name), os.path.join(D, os.path.basename(name))):
        if os.path.exists(p): return p
    sys.exit("找不到 " + name)

def ranges(name, field=1):
    for line in open(path(name), encoding="utf-8"):
        line = line.split("#")[0].strip()
        if not line: continue
        parts = [x.strip() for x in line.split(";")]
        r = parts[0]
        a, b = (r.split("..") + [r])[:2] if ".." in r else (r, r)
        yield int(a, 16), int(b, 16), parts[field:]

GCB = ["Other", "CR", "LF", "Control", "Extend", "ZWJ", "Regional_Indicator", "Prepend", "SpacingMark", "L", "V", "T", "LV", "LVT"]
WB = ["Other", "CR", "LF", "Newline", "Extend", "ZWJ", "Regional_Indicator", "Format", "Katakana", "Hebrew_Letter", "ALetter",
      "Single_Quote", "Double_Quote", "MidNumLet", "MidLetter", "MidNum", "Numeric", "ExtendNumLet", "WSegSpace"]
N = 0x110000
v = [0] * N
for a, b, f in ranges("auxiliary/GraphemeBreakProperty.txt"):
    for c in range(a, b + 1): v[c] |= GCB.index(f[0])
for a, b, f in ranges("auxiliary/WordBreakProperty.txt"):
    for c in range(a, b + 1): v[c] |= WB.index(f[0]) << 4
for a, b, f in ranges("emoji/emoji-data.txt"):
    if f[0] == "Extended_Pictographic":
        for c in range(a, b + 1): v[c] |= 1 << 9
INCB = {"Linker": 1, "Consonant": 2, "Extend": 3}
for a, b, f in ranges("DerivedCoreProperties.txt"):
    if f[0] == "InCB":
        for c in range(a, b + 1): v[c] |= INCB[f[1]] << 10
for a, b, f in ranges("Scripts.txt"):
    if f[0] in ("Han", "Hiragana"):
        for c in range(a, b + 1): v[c] |= (1 << 12) | (1 << (15 if f[0] == "Han" else 16))
for a, b, f in ranges("LineBreak.txt"):
    if f[0] == "SA":
        for c in range(a, b + 1): v[c] |= (1 << 12) | (1 << 17)
for c in range(N):
    if (v[c] >> 4) & 31 == WB.index("Katakana"): v[c] |= 1 << 12
for c in range(0xAC00, 0xD7A4): v[c] |= 1 << 13
for a, b, f in ranges("PropList.txt"):
    if f[0] == "Ideographic":
        for c in range(a, b + 1): v[c] |= 1 << 14

starts, vals = [], []
for c in range(N):
    if c == 0 or v[c] != v[c - 1]:
        starts.append(c); vals.append(v[c])

out = ["// 由 tools/gen-segment-tables.py 从 Unicode 17.0.0 的 UCD 生成，不要手改。位的含义见那个脚本。",
       "#ifndef TSN_SEGMENT_TABLES_H", "#define TSN_SEGMENT_TABLES_H",
       "#define TSN_SEG_N %d" % len(starts),
       "static const uint32_t tsn_seg_start[TSN_SEG_N] = {"]
for i in range(0, len(starts), 12):
    out.append("  " + ",".join("0x%x" % s for s in starts[i:i + 12]) + ",")
out.append("};")
out.append("static const uint32_t tsn_seg_val[TSN_SEG_N] = {")
for i in range(0, len(vals), 16):
    out.append("  " + ",".join("0x%x" % s for s in vals[i:i + 16]) + ",")
out.append("};")
out.append("#endif")
print("\n".join(out))
