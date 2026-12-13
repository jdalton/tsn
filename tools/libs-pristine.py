#!/usr/bin/env python3
"""libs-pristine.py — the library table's library sources are the upstream ones, byte for byte.

  tools/libs-pristine.py check [names...]    every library of bench/compare/libs/libs.json: the tree libs.json points at holds exactly
                                             the files recorded in bench/compare/libs/<name>/upstream.sha256, with those checksums
                                             (no file changed, none added, none missing). Exit 1 and the differences otherwise.
                                             tools/v2-libbench.sh runs this first and refuses to make a table when it fails.
  tools/libs-pristine.py fetch [names...]    download each library from upstream (bench/compare/libs/upstream.json: a GitHub commit
                                             or an npm tarball, plus its runtime dependencies from npm) into
                                             <root>/tsnative/libs-pristine/<name>/ (an existing tree is replaced)
  tools/libs-pristine.py record [names...]   write upstream.sha256 from the tree; only right after `fetch` (it is what `check` trusts)
  tools/libs-pristine.py verify [names...]   fetch into a temporary directory and compare with the recorded checksums: the record
                                             itself is what upstream publishes (needs the network)

upstream.json, per library:
  {"github": "owner/repo", "commit": "<40 hex>", "ref": "<tag, for the reader>", "version": "...",
   "keep": ["src", ...]            top-level paths of the repository that are kept (package.json and LICENSE* always are)
   "sub": "library"                the kept tree is this subdirectory of the repository (monorepos)
   "deps": {"entities": "9.0.0"}}  npm packages unpacked into node_modules/ (what `npm install` would give the library)
  {"npm": "highlight.js", "version": "10.7.3"}   the tree is the npm package itself
Nothing here is compiled or run: files are only downloaded, unpacked and hashed.
"""
import hashlib, io, json, os, shutil, sys, tarfile, tempfile, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
TSN = os.path.dirname(HERE)
ROOT = os.path.dirname(TSN)
LIBS = os.path.join(TSN, "bench/compare/libs")
SPEC = json.load(open(os.path.join(LIBS, "upstream.json")))
ENTRIES = {l["name"]: l for l in json.load(open(os.path.join(LIBS, "libs.json")))}


def tree_of(name):
    d = ENTRIES[name]["dir"]
    return os.path.join(TSN, d[6:]) if d.startswith("@repo/") else os.path.join(ROOT, d)


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "libs-pristine"})
    for attempt in range(4):
        try:
            return urllib.request.urlopen(req, timeout=120).read()
        except Exception as e:  # noqa
            err = e
    sys.exit("download failed: %s: %s" % (url, err))


def unpack(data, dst, keep=None, sub=""):
    """Unpack a .tar.gz whose members sit under one top directory into dst; keep: top-level names kept (None: all)."""
    tf = tarfile.open(fileobj=io.BytesIO(data), mode="r:gz")
    for m in tf:
        parts = m.name.split("/")[1:]
        if sub:
            s = sub.split("/")
            if parts[:len(s)] != s: continue
            parts = parts[len(s):]
        if not parts or ".." in parts: continue
        if keep is not None and parts[0] not in keep and not (len(parts) == 1 and (parts[0] == "package.json" or parts[0].upper().startswith("LICEN"))):
            continue
        p = os.path.join(dst, *parts)
        if m.isdir():
            os.makedirs(p, exist_ok=True)
        elif m.isfile():
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, "wb") as f: f.write(tf.extractfile(m).read())
        # symlinks and other members are not source files: left out


def fetch(name, dst):
    s = SPEC[name]
    shutil.rmtree(dst, ignore_errors=True); os.makedirs(dst)
    if "npm" in s:
        unpack(get("https://registry.npmjs.org/%s/-/%s-%s.tgz" % (s["npm"], s["npm"].split("/")[-1], s["version"])), dst)
    else:
        unpack(get("https://codeload.github.com/%s/tar.gz/%s" % (s["github"], s["commit"])), dst, set(s["keep"]), s.get("sub", ""))
    for dep, ver in sorted(s.get("deps", {}).items()):
        unpack(get("https://registry.npmjs.org/%s/-/%s-%s.tgz" % (dep, dep.split("/")[-1], ver)), os.path.join(dst, "node_modules", dep))


def sums(tree):
    out = {}
    for dp, dns, fns in os.walk(tree):
        dns.sort()
        for f in sorted(fns):
            p = os.path.join(dp, f)
            if os.path.islink(p): out[os.path.relpath(p, tree)] = "symlink"; continue
            out[os.path.relpath(p, tree)] = hashlib.sha256(open(p, "rb").read()).hexdigest()
        for d in list(dns):
            if os.path.islink(os.path.join(dp, d)): out[os.path.relpath(os.path.join(dp, d), tree)] = "symlink"
    return out


def recorded(name):
    p = os.path.join(LIBS, name, "upstream.sha256")
    if not os.path.exists(p): return None
    out = {}
    for line in open(p):
        if line.startswith("#") or not line.strip(): continue
        h, f = line.rstrip("\n").split("  ", 1)
        out[f] = h
    return out


def source_line(name):
    s = SPEC[name]
    src = "npm %s@%s" % (s["npm"], s["version"]) if "npm" in s else "https://github.com/%s commit %s (%s)%s" % (
        s["github"], s["commit"], s.get("ref", "no tag"), ", subdirectory " + s["sub"] if s.get("sub") else "")
    deps = "".join(", npm %s@%s" % kv for kv in sorted(s.get("deps", {}).items()))
    return src + deps


def compare(name, have):
    want = recorded(name)
    if want is None: return ["no bench/compare/libs/%s/upstream.sha256" % name]
    bad = []
    for f in sorted(set(want) | set(have)):
        if f not in have: bad.append("missing: " + f)
        elif f not in want: bad.append("not upstream's: " + f)
        elif want[f] != have[f]: bad.append("changed: " + f)
    return bad


def main():
    if len(sys.argv) < 2 or sys.argv[1] not in ("check", "fetch", "record", "verify"): sys.exit(__doc__)
    cmd = sys.argv[1]
    names = []
    for n in sys.argv[2:] or list(ENTRIES):
        # a libs-hinted variant: its base library is what is checked
        b = next((n[:len(n) - len(x)] for x in ("", "-hinted", "-perf", "-ago") if n.endswith(x) and n[:len(n) - len(x)] in ENTRIES), None)
        if b is None: sys.exit("no library %s in bench/compare/libs/libs.json" % n)
        if b not in names: names.append(b)
    rc = 0
    for name in names:
        if ENTRIES[name].get("own"):                      # our own workload, no library in it
            continue
        if name not in SPEC:
            print("FAIL %s: no entry in bench/compare/libs/upstream.json" % name); rc = 1; continue
        tree = tree_of(name)
        if cmd == "fetch":
            fetch(name, tree); print("fetched %s: %d files  <- %s" % (name, len(sums(tree)), source_line(name)))
        elif cmd == "record":
            s = sums(tree)
            with open(os.path.join(LIBS, name, "upstream.sha256"), "w") as f:
                f.write("# %s: %s\n# written by tools/libs-pristine.py record; checked by tools/libs-pristine.py check\n" % (name, source_line(name)))
                for k in sorted(s): f.write("%s  %s\n" % (s[k], k))
            print("recorded %s: %d files" % (name, len(s)))
        else:
            if cmd == "verify":
                tmp = tempfile.mkdtemp(); fetch(name, os.path.join(tmp, "t")); bad = compare(name, sums(os.path.join(tmp, "t"))); shutil.rmtree(tmp)
            else:
                bad = ["no tree at " + tree] if not os.path.isdir(tree) else compare(name, sums(tree))
            if bad:
                rc = 1; print("FAIL %s (%s): %d differences" % (name, source_line(name), len(bad)))
                for b in bad[:20]: print("   " + b)
            elif cmd == "verify" or os.environ.get("VERBOSE"):
                print("ok   %s: %d files  <- %s" % (name, len(recorded(name)), source_line(name)))
    if cmd == "check":
        print("libs-pristine: %s" % ("FAIL: a library tree is not the recorded upstream source" if rc else "%d library trees are the recorded upstream sources" % len([n for n in names if not ENTRIES[n].get("own")])))
    sys.exit(rc)


if __name__ == "__main__":
    main()
