#!/usr/bin/env python3
# licenses.py — the licence of every package in bench/train/node_modules.
#   python3 bench/train/licenses.py            writes bench/train/LICENSES.md (package, version, licence, where it was read)
#   python3 bench/train/licenses.py --check    exit 1 and a list when a package may not be in the repository:
#                                              GPL / AGPL / LGPL / SSPL / MPL / EPL / CDDL without a permissive alternative, "UNLICENSED",
#                                              or no licence at all (tools/v2-trainbench.sh runs this before every run)
#   python3 bench/train/licenses.py --missing  the packages without a licence file in the tree (name@version lines)
# The licence is package.json's `license` (or `licenses`); when that is absent or says UNLICENSED / "SEE LICENSE IN …", the
# text of the package's licence file (LICENSE* / LICENCE* / COPYING* / NOTICE*), then the header of its main file. A
# rejected package is taken out of node_modules and gets a line in bench/train/_license/README.md with the reason.
import json, os, re, sys
H = os.path.dirname(os.path.abspath(__file__)); NM = os.path.join(H, "node_modules")
BAD = re.compile(r"\b(A?GPL|LGPL|SSPL|MPL|EPL|CDDL)\b", re.I)   # copyleft, strong or weak: only permissive licences here
LICFILE = re.compile(r"^(licen[cs]e|copying|notice|unlicense)", re.I)

def packages(d, parent=""):
    for n in sorted(os.listdir(d)):
        p = os.path.join(d, n)
        if n.startswith("@"):
            for m in sorted(os.listdir(p)): yield from one(os.path.join(p, m), n + "/" + m, parent)
        elif not n.startswith("."): yield from one(p, n, parent)

def one(p, name, parent):
    if os.path.isfile(os.path.join(p, "package.json")): yield p, name, parent
    sub = os.path.join(p, "node_modules")
    if os.path.isdir(sub): yield from packages(sub, (parent + " > " if parent else "") + name)

def from_text(t):
    if re.search(r"GNU AFFERO", t, re.I): return "AGPL (text)"
    if re.search(r"GNU LESSER", t, re.I): return "LGPL (text)"
    if re.search(r"GNU GENERAL PUBLIC", t, re.I): return "GPL (text)"
    if re.search(r"Permission is hereby granted, free of charge", t): return "MIT (text)"
    if re.search(r"Apache License", t): return "Apache-2.0 (text)"
    if re.search(r"Redistribution and use in source and binary forms", t): return "BSD (text)"
    if re.search(r"Permission to use, copy, modify, and/or distribute", t): return "ISC (text)"
    if re.search(r"\bMIT\b[^\n]{0,40}licen[cs]e|licen[cs]e[^\n]{0,40}\bMIT\b|@license MIT", t, re.I): return "MIT (named in the text)"
    if re.search(r"\bBSD\b[^\n]{0,40}licen[cs]e|licen[cs]e[^\n]{0,40}\bBSD\b", t, re.I): return "BSD (named in the text)"
    if re.search(r"public domain|unlicense\.org", t, re.I): return "Public Domain (text)"
    return None

def read(p):
    try: return open(p, errors="replace").read(200000)
    except OSError: return ""

def info(p):
    j = json.load(open(os.path.join(p, "package.json")))
    lic = j.get("license")
    if isinstance(lic, list): j["licenses"] = lic; lic = None
    if isinstance(lic, dict): lic = lic.get("type")
    if not lic and j.get("licenses"): lic = " OR ".join((x.get("type") if isinstance(x, dict) else str(x)) for x in j["licenses"])
    files = [f for f in os.listdir(p) if LICFILE.match(f) and os.path.isfile(os.path.join(p, f))]
    src = "package.json"
    if not lic or re.match(r"UNLICENSED|SEE LICEN", str(lic), re.I):
        declared = lic; lic = None
        for f in files:
            lic = from_text(read(os.path.join(p, f)))
            if lic: src = f; break
        if not lic:
            for f in [j.get("main") or "index.js", "README.md", "Readme.md", "readme.md"]:
                f = f if isinstance(f, str) else "index.js"
                q = os.path.join(p, f)
                lic = from_text(read(q)[:6000]) if os.path.isfile(q) else None
                if lic: src = f + " (header)"; break
        if not lic: lic = "NONE" if not declared else str(declared); src = "package.json" if declared else "-"
        elif declared: src += "; package.json says " + str(declared)
    return str(j.get("version", "?")), str(lic), src, files

def verdict(lic):
    if lic == "NONE" or re.match(r"UNLICENSED|SEE LICEN", lic, re.I): return "no licence"
    alts = re.split(r"\s+OR\s+|\s+or\s+|/", lic.strip("()"))
    if all(BAD.search(a) for a in alts): return "copyleft (" + lic + ")"
    return None

rows = [(name, parent) + info(p) for p, name, parent in packages(NM)]
bad = [(r, verdict(r[3])) for r in rows if verdict(r[3])]
if "--missing" in sys.argv:
    for name, parent, ver, lic, src, files in rows:
        if not files: print(name + "@" + ver + ("\t" + parent if parent else ""))
    sys.exit(0)
if "--check" in sys.argv:
    for (name, parent, ver, lic, src, files), why in bad: print("licence check: %s %s%s: %s — it may not be in bench/train/node_modules (bench/train/_license/README.md)" % (name, ver, " (under " + parent + ")" if parent else "", why))
    sys.exit(1 if bad else 0)
count = {}
for r in rows: count[r[3]] = count.get(r[3], 0) + 1
def note(lic):
    if not BAD.search(lic) or verdict(lic): return ""
    alts = [a.strip() for a in re.split(r"\s+OR\s+|\s+or\s+|/", lic.strip("()")) if not BAD.search(a)]
    return "dual-licensed: taken under " + alts[0]
out = ["# Licences of bench/train/node_modules", "",
       "Made by `python3 bench/train/licenses.py` (do not edit). %d packages, permissive licences only: `--check` refuses GPL / AGPL / LGPL /" % len(rows),
       "SSPL / MPL / EPL / CDDL without a permissive alternative, UNLICENSED and packages without any licence; tools/v2-trainbench.sh runs it",
       "before every run. Packages that were refused: bench/train/_license/README.md.", "",
       "| licence | packages |", "|---|--:|"] + ["| %s | %d |" % (k, v) for k, v in sorted(count.items(), key=lambda kv: (-kv[1], kv[0]))] + ["",
       "| package | version | licence | read from | licence files in the tree | note |", "|---|---|---|---|---|---|"]
for name, parent, ver, lic, src, files in rows:
    out.append("| %s%s | %s | %s | %s | %s | %s |" % (name, " (under " + parent + ")" if parent else "", ver, lic, src, ", ".join(sorted(files)) or "–", note(lic)))
open(os.path.join(H, "LICENSES.md"), "w").write("\n".join(out) + "\n")
print(len(rows), "packages;", len(bad), "refused;", sum(1 for r in rows if not r[5]), "without a licence file in the tree")
for (name, parent, ver, lic, src, files), why in bad: print("  refused:", name, ver, why)
