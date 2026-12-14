#!/usr/bin/env python3
"""Local side of the comparison suite: collect sources into the package that remote/runner.py builds and runs on the
benchmark machine. Nothing is compiled locally (the local machine is shared): tsn itself comes from
tools/remote-build.sh, and the runner compiles every workload with it on the remote machine.

  prepare.py <pkgdir> [--groups algo,lib,sys,startup,http] [--only id,id] [--libs name,name]

Workload groups:
  algo     bench/<name>/main.ts (+ main.go when present): the classic algorithmic benchmarks
  lib      bench/compare/libs/<name>/{bench.ts,tsconfig.json} run inside the library's source tree (libs/libs.json says where)
  sys      bench/compare/sys/{json,regex,hash,hashbin}: systems workloads over generated inputs (sys/gen/gen.ts)
  startup  bench/compare/sys/hello: startup time, RSS, executable size
  http     bench/compare/sys/http: hello HTTP server under wrk / wrk2
  daemon   optional external daemon workload (off by default)
Package layout:
  manifest.json, gen.ts
  tsn/{target/release/tsn, rt, lib, tools/{cc-gc.sh,rt-libs.sh}, icu|net/target/release/*.a}   the compiler, as in a checkout
  tsnative/gc/whippet/{api,benchmarks}, tsnative/scriptc-try/shim/clang                           what tools/cc-gc.sh needs
  types/node_modules/{@types/node,undici-types}
  w/<id>/src/...       sources the runtimes execute; for libraries the library tree (with cmp-bench.ts)
  w/<id>/build/        algo/sys: main.ts + tsconfig.json for tsn (node_modules -> ../../../types/node_modules)
"""
import argparse, glob, json, os, shutil, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
TSN = os.path.dirname(os.path.dirname(HERE))
ROOT = os.path.dirname(TSN)                      # worktrees and the shared tsnative/ live side by side
TYPES = os.environ.get("TSN_TYPES_NODE", os.path.join(ROOT, "tsn/node_modules/@types/node"))
SKIP_DIRS = {".git", "test", "tests", "docs", "typescript", "@typescript", "census", "bugs", "benchmark", "prof", "asm", ".work"}
KEEP_EXT = (".ts", ".mts", ".cts", ".js", ".mjs", ".cjs", ".json", ".yaml", ".yml", ".txt", ".md")


def log(*a):
    sys.stderr.write("[prepare %s] %s\n" % (time.strftime("%H:%M:%S"), " ".join(str(x) for x in a))); sys.stderr.flush()


def run(cmd, cwd=None):
    p = subprocess.run(cmd, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    return p.returncode, p.stdout.decode("utf-8", "replace"), p.stderr.decode("utf-8", "replace")


def copy_tree(src, dst, skip=SKIP_DIRS):
    """Copy the source files a runtime or tsn needs (follows symlinks, skips tests/docs/build products)."""
    for dp, dns, fns in os.walk(src, followlinks=True):
        dns[:] = [d for d in dns if d not in skip and not d.startswith(".work")]
        rel = os.path.relpath(dp, src)
        for f in fns:
            if not f.endswith(KEEP_EXT): continue
            p = os.path.join(dp, f)
            try:
                if os.path.getsize(p) > 5 * 1024 * 1024: continue
            except OSError:
                continue
            q = os.path.join(dst, rel, f)
            os.makedirs(os.path.dirname(q), exist_ok=True)
            shutil.copy(p, q)


def toolchain(pkg, v2_only=False):
    """The tsn compiler and everything its two builds need, laid out like a checkout next to tsnative/."""
    t = os.path.join(pkg, "tsn")
    os.makedirs(os.path.join(t, "target/release")); os.makedirs(os.path.join(t, "tools"))
    shutil.copy(os.path.join(TSN, "target/release/tsn"), os.path.join(t, "target/release/tsn"))
    shutil.copytree(os.path.join(TSN, "rt"), os.path.join(t, "rt"), ignore=shutil.ignore_patterns("tests", ".work*"))
    shutil.copytree(os.path.join(TSN, "lib"), os.path.join(t, "lib"))
    if not v2_only:
        for f in ("tools/cc-gc.sh", "tools/rt-libs.sh"):
            shutil.copy(os.path.join(TSN, f), os.path.join(t, f))
    for lib in ("icu/target/release/libtsn_icu.a", "net/target/release/libtsn_net.a"):
        if os.path.exists(os.path.join(TSN, lib)):
            os.makedirs(os.path.dirname(os.path.join(t, lib)), exist_ok=True); shutil.copy(os.path.join(TSN, lib), os.path.join(t, lib))
    if not v2_only:
        w = os.path.join(ROOT, "tsnative/gc/whippet")
        for d in ("api", "benchmarks"):
            shutil.copytree(os.path.join(w, d), os.path.join(pkg, "tsnative/gc/whippet", d), ignore=shutil.ignore_patterns("*.o", "*.a"))
        os.makedirs(os.path.join(pkg, "tsnative/scriptc-try/shim"))
        shutil.copy(os.path.join(ROOT, "tsnative/scriptc-try/shim/clang"), os.path.join(pkg, "tsnative/scriptc-try/shim/clang"))
    ty = os.path.join(pkg, "types/node_modules")
    shutil.copytree(TYPES, os.path.join(ty, "@types/node"))
    ut = os.path.join(os.path.dirname(os.path.dirname(TYPES)), "undici-types")
    if os.path.exists(ut): shutil.copytree(ut, os.path.join(ty, "undici-types"))


def simple_workload(pkg, wid, group, srcdir, title, args=None, go=None, needs_inputs=False, contenders=None):
    wd = os.path.join(pkg, "w", wid); src = os.path.join(wd, "src"); build = os.path.join(wd, "build")
    os.makedirs(src); os.makedirs(build)
    shutil.copy(os.path.join(srcdir, "main.ts"), src)
    shutil.copy(os.path.join(srcdir, "main.ts"), build)
    shutil.copy(os.path.join(srcdir, "tsconfig.json"), build)
    os.symlink("../../../types/node_modules", os.path.join(build, "node_modules"))
    w = {"id": wid, "group": group, "title": title, "entry": "main.ts", "args": args or [], "needs_inputs": needs_inputs,
         "tsn_proj": "build", "tsn_tsconfig": "tsconfig.json"}
    if go and os.path.exists(os.path.join(srcdir, go)):
        shutil.copy(os.path.join(srcdir, go), os.path.join(wd, "main.go")); w["go"] = "main.go"
    if contenders: w["contenders"] = contenders
    return w


def daemon_workload(pkg):
    sys.path.insert(0, os.path.join(TSN, "tools"))
    import remote_census
    return remote_census.daemon_workload(pkg, TSN)


def lib_tree(lib, src, sub, mine, pkg_depth, rewrite=(), bench="bench.ts"):
    """One library tree with our bench in it: the library's files, then cmp-bench.ts, its tsconfig and the bench's own files."""
    libdir = os.path.join(TSN, lib["dir"][6:]) if lib["dir"].startswith("@repo/") else os.path.join(ROOT, lib["dir"])
    if lib.get("as_node_module"):
        # the library is only an npm package (no project tree of its own): src/ = node_modules/<name> + the bench
        copy_tree(libdir, os.path.join(src, "node_modules", lib["as_node_module"]))
    else:
        # "into": the library sits in that subdirectory, the bench above it (fuse.js: its package.json says "sideEffects": false,
        # which would let a bundler drop the bench's own `import "./preload"` if the bench were inside the package)
        copy_tree(libdir, os.path.join(src, lib["into"]) if lib.get("into") else src)
    if lib.get("patch"):
        # a libs-hinted variant (libs-hinted/README.md): the library tree with the rewrites `tsn check --perf` suggested
        subprocess.run(["patch", "-s", "-p1", "-d", src, "-i", os.path.join(HERE, lib["patch"])], check=True)
    if lib.get("hints"):
        # Keep the workload list stable, but make repeated baseline runs visible.
        hints = os.path.join(HERE, lib["hints"])
        if any(f.endswith(".tsnhint.ts") for _, _, files in os.walk(hints) for f in files):
            shutil.copytree(hints, os.path.join(src, sub, "hints"), dirs_exist_ok=True)
        else:
            print(f"warning: no AGO hints for {lib['name']} in {lib['hints']}, running unchanged source", file=sys.stderr)
    for f in sorted(os.listdir(mine)):
        # what the bench itself needs beside the library (an input file, a preload module): ours, not the library's
        if f not in ("bench.ts", "bench-v1.ts", "tsconfig.json", "upstream.sha256") and os.path.isfile(os.path.join(mine, f)):
            shutil.copy(os.path.join(mine, f), os.path.join(src, sub, f))
    bench = open(os.path.join(mine, bench)).read()
    for a, b in rewrite: bench = bench.replace(a, b)
    open(os.path.join(src, sub, "cmp-bench.ts"), "w").write(bench)
    shutil.copy(os.path.join(mine, "tsconfig.json"), os.path.join(src, sub, "cmp-bench.tsconfig.json"))
    if lib.get("no_typecheck"):
        # the reason is the value; the tools' build.sh export TSN_NO_TYPECHECK=1 when the file is there
        open(os.path.join(src, sub, "cmp-bench.notypecheck"), "w").write(lib["no_typecheck"] + "\n")
    tc = json.load(open(os.path.join(mine, "tsconfig.json")))
    if "node" in tc.get("compilerOptions", {}).get("types", []) and not os.path.exists(os.path.join(src, "node_modules/@types/node")):
        # tsn resolves @types/node from an ancestor node_modules, as tsc does: give the copied tree one
        os.makedirs(os.path.join(src, "node_modules/@types"), exist_ok=True)
        os.symlink("../" * pkg_depth + "types/node_modules/@types/node", os.path.join(src, "node_modules/@types/node"))
        if not os.path.exists(os.path.join(src, "node_modules/undici-types")):
            os.symlink("../" * (pkg_depth - 1) + "types/node_modules/undici-types", os.path.join(src, "node_modules/undici-types"))


def lib_workload(pkg, lib, v2_only=False):
    """libs.json: "dir" is the library's source exactly as upstream publishes it (tools/libs-pristine.py checks that against
    libs/<name>/upstream.sha256): v2, Node and Bun are built from it. "v1": {"dir", "subdir", "imports"} is the tree v1 is built
    from, when v1 needs the patched sources of its time: the same bench.ts with the import paths rewritten ("imports": [from, to])."""
    name = lib["name"]
    wid = "lib-" + name
    # "dir" is relative to the root that holds the worktrees; "@repo/..." is relative to this checkout
    wd = os.path.join(pkg, "w", wid); src = os.path.join(wd, "src")
    os.makedirs(wd)
    mine = os.path.join(HERE, "libs", lib.get("base", name))
    rewrite = (); patched = False
    if (lib.get("patch") or os.environ.get("TSN_LIBS_PATCHED")) and lib.get("v1"):
        # TSN_LIBS_PATCHED=1: every runtime gets the patched tree of v1's time (what the table was before the sources went back to
        # upstream's; only for measuring what that change did, docs/REPORT-v2pristine.md)
        # a libs-hinted variant is a diff against the tree of its time (the v1 one): a modified library by design, all of it built from there
        rewrite = lib["v1"].get("imports", ()); lib = dict(lib, dir=lib["v1"]["dir"], subdir=lib["v1"].get("subdir", ""), into=""); patched = True
    # bench-v1.ts: the caller as it was written around v1's gaps (typed locals for any values, internal modules instead of the
    # package index, ...), where bench.ts is now written the way a user of the library would; the patched tree gets that one
    old_bench = "bench-v1.ts" if os.path.exists(os.path.join(mine, "bench-v1.ts")) else "bench.ts"
    sub = lib.get("subdir", "")                   # the bench sits in a subdirectory of the library tree (its own tsconfig there)
    lib_tree(lib, src, sub, mine, 5, rewrite, old_bench if patched else "bench.ts")
    entry = os.path.join(sub, "cmp-bench.ts") if sub else "cmp-bench.ts"
    w = {"id": wid, "group": "lib", "title": name, "entry": entry, "bundle_src": entry, "args": lib.get("args", []),
         "env": lib.get("env", {}), "libdir": lib["dir"], "timeout": 300,
         "tsn_proj": os.path.join("src", sub) if sub else "src", "tsn_tsconfig": "cmp-bench.tsconfig.json"}
    v1 = lib.get("v1")
    # TSN_LIBS_V1_UPSTREAM=1: v1 from the upstream tree too (to see which libraries v1 cannot build unchanged)
    if not v2_only and v1 and not lib.get("patch") and not os.environ.get("TSN_LIBS_PATCHED") and not os.environ.get("TSN_LIBS_V1_UPSTREAM"):
        vsub = v1.get("subdir", "")
        # (an AGO variant's hint files are for v2: v1 gets the plain tree, as for the base library)
        lib_tree(dict(lib, dir=v1["dir"], into="", hints=None), os.path.join(wd, "v1src"), vsub, mine, 5, v1.get("imports", ()), old_bench)
        w["v1_proj"] = os.path.join("v1src", vsub) if vsub else "v1src"; w["v1_libdir"] = v1["dir"]
    return w


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pkg")
    ap.add_argument("--groups", default="algo,lib,sys,startup,http")
    ap.add_argument("--only", default="")
    ap.add_argument("--libs", default="")
    ap.add_argument("--v2-only", action="store_true", help="omit legacy v1 sources, build scripts and GC dependencies")
    a = ap.parse_args()
    pkg = os.path.abspath(a.pkg)
    if not os.path.exists(os.path.join(TSN, "target/release/tsn")):
        sys.exit("no target/release/tsn: run tools/remote-build.sh --all first")
    shutil.rmtree(pkg, ignore_errors=True); os.makedirs(os.path.join(pkg, "w"))
    toolchain(pkg, a.v2_only)
    groups = set(a.groups.split(","))
    only = set(x for x in a.only.split(",") if x)
    want = lambda wid: not only or wid in only
    ws = []
    if "algo" in groups:
        for d in sorted(glob.glob(os.path.join(TSN, "bench/*/main.ts"))):
            n = os.path.basename(os.path.dirname(d)); wid = "algo-" + n
            if not want(wid) or not os.path.exists(os.path.join(os.path.dirname(d), "tsconfig.json")): continue
            ws.append(simple_workload(pkg, wid, "algo", os.path.dirname(d), n, go="main.go"))
    if "lib" in groups:
        libs = json.load(open(os.path.join(HERE, "libs/libs.json")))
        # libs-hinted/libs.json: {"name": "<lib>-hinted", "base": "<lib>", "patch": "libs-hinted/<lib>/hinted.diff"}, the rest from the base entry;
        # {"name": "<lib>-ago", "base": "<lib>", "hints": "libs-hinted/<lib>/ago"}: the unchanged tree with its AGO hint files
        hp = os.path.join(HERE, "libs-hinted/libs.json")
        if os.path.exists(hp):
            base = {l["name"]: l for l in libs}
            libs = libs + [dict(base[h["base"]], **h) for h in json.load(open(hp))]
        sel = set(x for x in a.libs.split(",") if x)
        # every tool that builds the library workloads comes through here: no package when a library tree is not the recorded
        # upstream source (tools/libs-pristine.py; `fetch <name>` restores a tree)
        chk = subprocess.run([sys.executable, os.path.join(TSN, "tools/libs-pristine.py"), "check"] + sorted(sel & set(l["name"] for l in libs)), stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        if chk.returncode != 0 and (not sel or sel & set(l["name"] for l in libs)):
            sys.exit(chk.stdout.decode("utf-8", "replace") + "prepare.py: refused (a library tree is not upstream's)")
        for lib in libs:
            if (sel and lib["name"] not in sel) or not want("lib-" + lib["name"]): continue
            ws.append(lib_workload(pkg, lib, a.v2_only))
    S = os.path.join(HERE, "sys")
    if "sys" in groups:
        for n, f in (("json", "data.json"), ("regex", "log.txt"), ("hash", "blob.txt"), ("hashbin", "blob.bin")):
            wid = "sys-" + n
            if want(wid):
                ws.append(simple_workload(pkg, wid, "sys", os.path.join(S, n), n, args=["$INPUTS/" + f], go="main.go", needs_inputs=True))
    if "startup" in groups and want("startup-hello"):
        ws.append(simple_workload(pkg, "startup-hello", "startup", os.path.join(S, "hello"), "hello world", go="main.go"))
    if "http" in groups and want("http-hello"):
        ws.append(simple_workload(pkg, "http-hello", "http", os.path.join(S, "http"), "HTTP hello server", go="main.go",
                                  contenders=["node", "bun", "deno", "tsn-malloc", "tsn-gc", "bun-aot", "scriptc", "go"]))
    if "daemon" in groups:
        dw = daemon_workload(pkg)
        if want(dw["id"]):
            ws.append(dw)
    shutil.copy(os.path.join(S, "gen/gen.ts"), os.path.join(pkg, "gen.ts"))
    rc, head, _ = run(["git", "-C", TSN, "rev-parse", "HEAD"])
    rc, dirty, _ = run(["git", "-C", TSN, "status", "--porcelain", "--untracked-files=no", "--", "src", "rt", "lib"])
    meta = {"tsn_commit": head.strip(), "tsn_dirty": bool(dirty.strip()), "prepared": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "cflags_malloc": "-O2 -w -fno-strict-aliasing -ffp-contract=off", "gc_build": "tools/cc-gc.sh (zig cc 0.17.1, thin LTO, Whippet)"}
    # TSN_BENCH_ENV="K=V,K2=V2": extra environment for every workload (tsn build and runs), e.g. A/B runs of a compiler switch
    extra = dict(kv.split("=", 1) for kv in os.environ.get("TSN_BENCH_ENV", "").split(",") if "=" in kv)
    for w in ws:
        w["env"] = dict(w.get("env", {}), **extra)
    json.dump({"meta": meta, "workloads": ws}, open(os.path.join(pkg, "manifest.json"), "w"), indent=1)
    log("%d workloads in %s" % (len(ws), pkg))


if __name__ == "__main__":
    main()
