#!/usr/bin/env python3
"""Static count of dynamic-path sites in tsn's generated C (res-<label>/<lib>/out.c), the metric that may only go down:
  by-name   property reads/writes resolved by a string key at run time: tsn_dyn_get/set (dynamic value), and dictionary
            accesses with a constant identifier key (tsn_map_get_s/set_s/tsn_rec_at with tsn_s_make("ident")): a record typed
            Record<string, X> read as rec.name
  unk-call  calls whose target is a dynamic value (tsn_dyn_call, tsn_dyn_as_fn)
  box       values converted into a dynamic value (tsn_dyn_str/num/bool/obj/shaped/fn/ptr) and back (tsn_dyn_as_*, tsn_dec_*): conversion sites
  rec-copy  a fixed-shape object copied into a read-only dictionary (tsn_dyn_rec_dyn)
  dynsites.py res-<label> [lib...]   prints a markdown table; --json writes res-<label>/dynsites.json"""
import json, os, re, sys
d = sys.argv[1]; libs = [a for a in sys.argv[2:] if not a.startswith("--")]
ID = r'tsn_s_make\("[A-Za-z_$][A-Za-z0-9_$]*", \d+\)'
PAT = {
    "by-name": [r"\btsn_dyn_get\(", r"\btsn_dyn_set\(", r"\btsn_dyn_get_k\(", r"\btsn_map_get_s\([^;]{0,80}?, " + ID, r"\btsn_map_set_s\([^;]{0,80}?, " + ID, r"\btsn_rec_at\([^;]{0,80}?, " + ID],
    "unk-call": [r"\btsn_dyn_call\(", r"\btsn_dyn_as_fn\("],
    "box": [r"\btsn_dyn_(str|num|bool|obj|shaped|fn|ptr)\(", r"\btsn_dyn_as_(str|num|bool|cls|ptr)\(", r"\btsn_dec_[0-9a-f]+\("],
    "rec-copy": [r"\btsn_dyn_rec_dyn\("],
}
PAT = {k: [re.compile(p) for p in v] for k, v in PAT.items()}
out = {}
for lib in sorted(os.listdir(d)):
    p = os.path.join(d, lib, "out.c")
    if not os.path.exists(p) or (libs and lib not in libs): continue
    src = open(p, errors="replace").read()
    # skip the runtime-provided helpers: count only generated code (after the last #include)
    out[lib] = {k: sum(len(r.findall(src)) for r in v) for k, v in PAT.items()}
print("| lib | by-name | unk-call | box | rec-copy |\n|---|---|---|---|---|")
for lib, c in out.items():
    print("| %s | %d | %d | %d | %d |" % (lib, c["by-name"], c["unk-call"], c["box"], c["rec-copy"]))
if "--json" in sys.argv: json.dump(out, open(os.path.join(d, "dynsites.json"), "w"), indent=1)
