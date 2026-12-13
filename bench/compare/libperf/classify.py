#!/usr/bin/env python3
"""Attribute perf self samples (res-<label>/<lib>/perf.txt) to cost classes; print a markdown table.
  classify.py res-<label> [--top N]  (--top: also list the top symbols of each library)"""
import json, os, re, sys
CL = [
    ("gc", r"^(gc_|trace_|large_object_space|nofl_|collect$|compiler_rt\.fastMemset|tsn_alloc|mmc_|trigger_collection|tsn_gc|copy_space|field_|tracer_|gc$)"),
    ("dyn", r"^(tsn_dyn_|tsn_get_S_|tsn_set_S_|tsn_keys_S_|tsn_has_S_|tsn_dfb_|tsn_dfu_|tsn_dec_|tsn_fn_adapt|tsn_d2d|tsn_shape|tsn_ck_|tsn_box|tsn_unbox|tsn_dynv)"),
    ("map", r"^tsn_map_"),
    ("regex", r"^(lre_|tsn_re_|lre)"),
    ("string", r"^(tsn_s_|tsn_sv_|tsn_concat|tsn_append|tsn_str|f_js_array_join|tsn_int_str|tsn_num_str|tsn_dtoa|tsn_utf|tsn_sb_|tsn_u16|tsn_strb|__GI_____strtod|str_to_mpn|tsn_d2s|tsn_fmt)"),
    ("array", r"^(tsn_arr_|tsn_ai_|tsn_ta_|tsn_concat_arr)"),
    ("math", r"^(compiler_rt\.(fmod|exp|log|pow|sin|cos)|math\.|fmod|exp2|ldexp|tsn_floor|tsn_mod|__floattidf|compiler_rt\.float)"),
    ("mem", r"^compiler_rt\.mem(cpy|move)"),
    ("kernel", r"^\[k\]"),
    ("compiled", r"^(lam|f_|fi_|m_|sm_|ctor_|main$|get_|set_|g_|init_|cl_|st_|M\d)"),
]
CL = [(n, re.compile(p)) for n, p in CL]
def cls(sym, kind):
    if kind == "k": return "kernel"
    if sym.startswith("tsn_concat_arr"): return "array"
    for n, p in CL:
        if p.search(sym): return n
    return "other"
d = sys.argv[1]; top = int(sys.argv[sys.argv.index("--top") + 1]) if "--top" in sys.argv else 0
names = [n for n in ("gc", "dyn", "map", "regex", "string", "array", "math", "mem", "compiled", "kernel", "other")]
print("| lib | tsn ms | node ms | tsn/node | " + " | ".join(names) + " |")
print("|" + "---|" * (4 + len(names)))
rows = []
for lib in sorted(os.listdir(d)):
    p = os.path.join(d, lib, "perf.txt")
    if not os.path.exists(p): continue
    t = json.load(open(os.path.join(d, lib, "time.json")))
    acc = {n: 0.0 for n in names}; syms = []
    for line in open(p, errors="replace"):
        m = re.match(r"\s+([\d.]+)%\s+\[(.)\]\s+(\S+)", line)
        if not m: continue
        pc, kind, sym = float(m.group(1)), m.group(2), m.group(3)
        c = cls(sym, kind); acc[c] += pc; syms.append((pc, sym, c))
    r = t["tsn_ms"] / t["node_ms"] if t.get("tsn_ms") and t.get("node_ms") else 0
    rows.append((r, lib, t, acc, syms))
for r, lib, t, acc, syms in sorted(rows, key=lambda x: -x[0]):
    print("| %s | %s | %s | %.2f | " % (lib, t.get("tsn_ms"), t.get("node_ms"), r) + " | ".join("%.0f" % acc[n] for n in names) + " |")
if top:
    for r, lib, t, acc, syms in sorted(rows, key=lambda x: -x[0]):
        print("\n%s: " % lib + ", ".join("%s %.1f%% (%s)" % (s, pc, c) for pc, s, c in syms[:top]))
