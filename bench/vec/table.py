#!/usr/bin/env python3
# table.py results-<label>.json: GB/s per kernel x variant, for 1 MiB and 64 KiB.
import json, sys
r = json.load(open(sys.argv[1]))
print(r.get("_info", {}))
cols = ["tsn_before_O2", "tsn_before_O3", "tsn_O2", "tsn_O3", "node", "go", "c_O2", "c_O3"]
for n in ("1048576", "65536"):
    print(f"\n### {'1 MiB' if n == '1048576' else '64 KiB'} (GB/s; * = stdout differs from Node)")
    print("| kernel | " + " | ".join(cols) + " | libraries |")
    print("|---" * (len(cols) + 2) + "|")
    for k, v in r.items():
        if k.startswith("_"): continue
        cells = []
        for c in cols:
            x = v.get(c, {})
            g = x.get("gbps", {}).get(f"time {n}")
            cells.append("—" if g is None else f"{g:.2f}" + ("" if x.get("same", True) else "*"))
        libs = []
        for c in ("c_O2", "c_O3", "go"):
            for lab, g in v.get(c, {}).get("gbps", {}).items():
                l, nn = lab.rsplit(" ", 1)
                if nn == n and l != "time": libs.append(f"{c}:{l[5:]} {g:.2f}")
        print(f"| {k} | " + " | ".join(cells) + " | " + "; ".join(libs) + " |")
