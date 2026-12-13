#!/usr/bin/env python3
"""Implementation of tools/v2-gate.sh (usage at the top of that file).

The v2 regression gate: the whole tests/cases* corpus through v2 (tools/v2-corpus.sh: its machines, sharding and per-case
comparison, run as a subprocess with a private report/TSV path) and the tests/v2 set (tools/v2-try.sh's default set and its
remote script tools/v2-try-run.sh, run as parallel processes on one pool machine), then:
  - a program of tests/v2-pass.txt that does not pass is re-run once (tools/v2-corpus.sh --pick); failing twice = REGRESSION,
    failing then passing = flaky (does not fail; listed as a candidate for tests/v2-flaky.txt);
  - a tests/v2 test that fails is re-run once on the same machine, same rule;
  - programs that pass but are not on the list are counted; --update adds them to the list (only when the gate passes).
"""
import argparse, concurrent.futures as cf, importlib.util, io, os, random, re, shlex, shutil, subprocess, sys, tarfile, tempfile, time
TOOLS = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TOOLS)
import ibx, remote_build


def _load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    return mod


rg = _load("remote_gate", os.path.join(TOOLS, "remote-gate.py"))       # machine pool, machine lock, idle check
vc = _load("v2_corpus", os.path.join(TOOLS, "v2-corpus.py"))            # the corpus' case enumeration (cases_of)

TSN = ibx.TSN
PASS_FILE = "tests/v2-pass.txt"
FLAKY_FILE = "tests/v2-flaky.txt"
T0 = time.time()
RETRY_MAX = 150          # more first-run failures than this on the list is a real breakage, not flakiness: no re-run
STATUS = dict(vc.CATS)


def log(msg):
    sys.stderr.write("[v2-gate %4ds] %s\n" % (time.time() - T0, msg)); sys.stderr.flush()


def read_list(path):
    """(header comment lines, entries) of a list file; entries are `suite/name`."""
    head, items = [], []
    try:
        for l in open(path):
            l = l.rstrip("\n")
            if l.startswith("#") or not l.strip():
                if not items: head.append(l)
                continue
            items.append(l.strip())
    except OSError:
        pass
    return head, items


def write_list(path, head, items):
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        for l in head: f.write(l + "\n")
        for x in sorted(set(items)): f.write(x + "\n")
    os.replace(tmp, path)


def parse_tsv(path):
    recs = {}
    try:
        for l in open(path, errors="replace"):
            if l.startswith("#"): continue
            p = l.rstrip("\n").split("\t", 3)
            if len(p) >= 3: recs["%s/%s" % (p[0], p[1])] = (p[2], p[3] if len(p) > 3 else "")
    except OSError:
        pass
    return recs


def git(args):
    p = subprocess.run(["git", "-C", TSN] + args, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
    return p.stdout.strip() if p.returncode == 0 else ""


def v2_test_at(rev, n):
    """Did tests/v2 test <n> (a run.sh name) exist at rev?"""
    paths = ["tests/v2/rt/%s.c" % n[3:]] if n.startswith("rt_") else []
    paths += ["tests/v2/%s.ts" % n, "tests/v2/%s/main.ts" % n]
    return any(subprocess.run(["git", "-C", TSN, "cat-file", "-e", "%s:%s" % (rev, p)], stderr=subprocess.DEVNULL).returncode == 0
               for p in paths)


def st_name(st):
    return "%s (%s)" % (st, STATUS.get(st, "?"))


# ---------------------------------------------------------------- the corpus (tools/v2-corpus.sh)
tries = []        # running tests/v2 jobs: what stops each one and removes its marker
children = []     # running corpus processes: stopped when the gate is (main)


def stop_child(p):
    if p.poll() is not None: return
    p.terminate()
    try: p.wait(timeout=90)
    except subprocess.TimeoutExpired: p.kill()


def corpus(tmp, label, extra, timeout, env=None):
    tsv = os.path.join(tmp, label + ".tsv"); out = os.path.join(tmp, label + ".out")
    cmd = ["bash", os.path.join(TOOLS, "v2-corpus.sh"), "--no-pi", "--report", os.path.join(tmp, label + ".md"), "--tsv", tsv] + extra
    log("corpus (%s): %s" % (label, " ".join(shlex.quote(c) for c in cmd[2:])))
    t = time.time()
    with open(out, "w") as f:
        try:
            # (stopped with SIGTERM, not killed: it then removes its markers on the machines, tools/v2-corpus.py cleanup)
            p = subprocess.Popen(cmd, cwd=TSN, stdout=f, stderr=subprocess.STDOUT, env=dict(os.environ, **(env or {})))
            children.append(p)
            rc = p.wait(timeout=timeout)
        except subprocess.TimeoutExpired:
            stop_child(p)
            rc = 124; f.write("\nv2-gate: timed out after %ds\n" % timeout)
    text = open(out, errors="replace").read()
    log("corpus (%s): rc %d in %ds" % (label, rc, time.time() - t))
    return rc, parse_tsv(tsv), text


# ---------------------------------------------------------------- tests/v2 (tools/v2-try.sh's set, in parallel on one machine)
TRY_JOBS = 12
PRECHECK = "v2-try-precheck"    # pseudo test: tools/v2-try.sh's own checks before any test runs (never listed, always fails the gate)


def try_script(run, tag, jobs, env):
    # flock -w: share the machine with the gates / corpus shards (they skip a machine whose lock is held); every process claims
    # the next test (CLAIM), with its own emission cache; the failures are re-run once in a fresh process (__RETRY__ section)
    return r"""R=%(run)s; cd $R || exit 77
exec 9>%(gate)s/machine.lock; flock -w 900 9 || { echo __BUSY__; exit 75; }
mkdir -p /data/home/.tsn-active; touch -d '330 minutes ago' /data/home/.tsn-active/%(tag)s
tar xzf pkg.tgz || { echo __SETUP_FAILED__; exit 76; }
if [ -d types ]; then mkdir -p node_modules/@types; ln -sfn $PWD/types/node node_modules/@types/node; [ -d types/undici-types ] && ln -sfn $PWD/types/undici-types node_modules/undici-types; fi
export %(env)s SKIP_SETUP=1
echo __STARTED__
( M=/data/home/.tsn-active/%(tag)s; while [ -e $M ]; do touch -c -d '330 minutes ago' $M; sleep 300; done ) > /dev/null 2>&1 9>&- & KEEP=$!; PIDS=
for j in $(seq 1 %(jobs)d); do CLAIM=claim CACHE=cache.$j bash run.sh > o.$j.txt 2>&1 & PIDS="$PIDS $!"; done
wait $PIDS; kill $KEEP 2>/dev/null
cat o.*.txt
F=$(cat o.*.txt | sed -n 's/^FAIL \([^ ]*\) .*/\1/p' | tr '\n' ' ')
if [ -n "$F" ]; then echo __RETRY__; CACHE=cache.r bash run.sh $F; fi
echo __DONE__
""" % dict(run=run, gate=rg.GATE, tag=tag, jobs=jobs, env=env)


def parse_try(text):
    """{name: (ok, why, [diff lines])} of one run.sh output."""
    res = {}; cur = None
    for l in text.split("\n"):
        m = re.match(r"^(PASS|FAIL) (\S+)(?: \((.*)\))?$", l)
        if m:
            cur = m.group(2); res[cur] = (m.group(1) == "PASS", m.group(3) or "", [])
        elif l.startswith("v2: ") and " passed, " in l:
            cur = None
        elif cur and not res[cur][0] and l.strip():
            res[cur][2].append(l)
    return res


def tests_v2(tmp, timeout, machine_hint, opt=None, slot=0):
    """Run tests/v2 (the default set of tools/v2-try.sh). Returns (ok_infra, first {name: ...}, retry {name: ...}, names, note).
    opt: TSN_V2_OPT for this run (default: the environment's); slot: which idle machine from the back (parallel runs)."""
    if opt is None: opt = os.environ.get("TSN_V2_OPT", "")
    prep = os.path.join(tmp, "try" if not slot else "try%d" % slot); os.makedirs(prep)
    p = subprocess.run(["bash", os.path.join(TOOLS, "v2-try.sh")], cwd=TSN, env=dict(os.environ, V2_TRY_PREPARE=prep),
                       stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    if p.returncode:
        fails = [l for l in p.stdout.split("\n") if l.startswith("FAIL ")]
        if fails:      # a check of v2-try.sh itself (e.g. lib natives without a definition in rt): a failure, not infrastructure
            return True, {PRECHECK: (False, "v2-try.sh check", fails)}, {}, [PRECHECK], ""
        return False, {}, {}, [], "preparing tests/v2 failed: %s" % p.stdout.strip()[-400:]
    names = sorted([re.sub(r"\.ts$", "", x) for x in os.listdir(os.path.join(prep, "t"))] +
                   ["rt_" + x[:-2] for x in os.listdir(os.path.join(prep, "rtt")) if x.endswith(".c")])
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz", compresslevel=1) as tf:
        for x in os.listdir(prep): tf.add(os.path.join(prep, x), arcname=x)
    data = buf.getvalue()
    cl = ibx.Client()
    ms = [m for m in cl.machines() if not remote_build.excluded(m)]
    cands, pooled = rg.pick_machines(cl, ms, 16)
    if not pooled or not cands:
        return False, {}, {}, names, "no remote pool machine for tests/v2"
    # the corpus takes the front of the same order (home machine, then idle ones): take an idle one from the back
    idle = [m for m in cands[1:] if m.get("state") != "running"]
    pool = idle or cands[1:] or cands
    m = pool[-1 - slot % len(pool)] if not machine_hint else next((x for x in ms if machine_hint in (x["id"], x.get("name"))), None)
    if not m:
        return False, {}, {}, names, "machine %s not found" % machine_hint
    mid = m["id"]; tag = "v2g-%d-%x" % (os.getpid(), random.randrange(1 << 20))
    run = "%s/run-%s" % (rg.GATE, tag)
    log("tests/v2: %d tests on %s (%d KB), %d processes" % (len(names), m.get("name"), len(data) // 1024, TRY_JOBS))
    t = time.time()
    def clean():
        if clean in tries: tries.remove(clean)
        try:
            out = cl.exec(mid, "%s; rm -rf %s /data/home/.tsn-active/%s; %s" % (rg.kill_sh(run), run, tag, rg.IDLE_SH), 60, wake=False)[1]
            if out.strip().split("\n")[-1:] == ["idle"]: cl.suspend(mid)
        except Exception as e:
            log("tests/v2: cleanup on %s: %s" % (m.get("name"), e))
    tries.append(clean)
    try:
        cl.ensure_running(mid, m.get("state"), quiet=True)
        cl.put(mid, run + "/pkg.tgz", data)
        env = "KEEP_C= DIFF_LINES=20 STRESS=%s OPT=%s VFLAG=%s" % (
            shlex.quote(os.environ.get("V2_STRESS", "1")), shlex.quote(opt),
            "" if os.environ.get("V2_VERIFY", "1") == "0" else "-DTSN2_VERIFY")
        rc, text = ibx.run_detached(cl, mid, run + "/job", try_script(run, tag, TRY_JOBS, env), timeout=timeout)
    finally:
        clean()
    log("tests/v2: rc %d in %ds" % (rc, time.time() - t))
    open(os.path.join(tmp, "try%s.out" % (slot or "")), "w").write(text)
    if rc in (75, 76) or "__DONE__" not in text:
        return False, {}, {}, names, "tests/v2 run on %s failed (rc %d): %s" % (m.get("name"), rc, text.strip()[-400:])
    first_text, _, retry_text = text.partition("__RETRY__")
    return True, parse_try(first_text), parse_try(retry_text), names, ""


# ---------------------------------------------------------------- pi smoke (tools/pi/v2-smoke.sh through tools/remote-pi.sh)
def pi_smoke(tmp, timeout, opt, run, slot=2):
    """pi's cli.ts through tsn + v2 to C (split units; no gcc), on an idle pool machine (from the back, as tests/v2), holding its gate
    lock; with `run` also compiled -O0, linked, and `--version` compared with Node's. Returns (ok_infra, failure or "", note)."""
    cl = ibx.Client()
    ms = [m for m in cl.machines() if not remote_build.excluded(m)]
    cands, pooled = rg.pick_machines(cl, ms, 16)
    if not pooled or not cands:
        return False, "", "no remote pool machine for the pi smoke step"
    idle = [m for m in cands[1:] if m.get("state") != "running"]
    pool = idle or cands[1:] or cands
    m = pool[-1 - slot % len(pool)]
    body = ("exec 9>%s/machine.lock; flock -w 600 9 || { echo __BUSY__; exit 75; }\nOPT=%s RUN=%s TIMEOUT=%d bash $TSN_HOME/tools/pi/v2-smoke.sh 9>&-\n"
            % (rg.GATE, shlex.quote(opt), "1" if run else "", max(60, timeout - 120)))
    env = dict(os.environ, TSN_ANY_PROFILE="1", TSN_PI_MACHINE=m["id"], TSN_PI_SLOT="gate", TSN_PI_TIMEOUT=str(timeout))
    log("pi smoke: cli.ts to C%s on %s (TSN_V2_OPT=%s)" % (", -O0 build, --version" if run else "", m.get("name"), opt or ""))
    t = time.time(); out = os.path.join(tmp, "pi-smoke.out")
    with open(out, "w") as f:
        try:
            p = subprocess.Popen(["bash", os.path.join(TOOLS, "remote-pi.sh"), "-c", body], cwd=TSN, stdout=f, stderr=subprocess.STDOUT, env=env)
            children.append(p)
            rc = p.wait(timeout=timeout + 300)
        except subprocess.TimeoutExpired:
            stop_child(p); rc = 124
    text = open(out, errors="replace").read()
    log("pi smoke: rc %d in %ds" % (rc, time.time() - t))
    r = re.search(r"__SMOKE_RC__(\d+) (\d+)", text)
    if not r:
        return False, "", "pi smoke step did not report (rc %d): %s" % (rc, " / ".join(text.strip().split("\n")[-3:]))
    err = (re.findall(r"__SMOKE_ERR__(.*)", text) or [""])[0].strip()
    if r.group(1) == "124":
        return False, "", "pi smoke: tsn build timed out after %ss (environment? re-run)" % r.group(2)
    if r.group(1) != "0":
        return True, "tsn build exit %s after %ss: %s" % (r.group(1), r.group(2), err or "(no error line; see the log)"), ""
    note = "cli.ts to C in %ss" % r.group(2)
    u = re.search(r"__SMOKE_UNITS__(\d+) (\d+)", text)
    if u: note += " (%s units, %s MB)" % (u.group(1), u.group(2))
    mk = re.search(r"__SMOKE_MAKE__(\d+) (\d+)", text)
    if run and not mk:
        return False, "", "pi smoke: no compile result: %s" % " / ".join(text.strip().split("\n")[-3:])
    if mk:
        if mk.group(1) != "0":
            return True, "make -O0 exit %s: %s" % (mk.group(1), err or "(see the log)"), ""
        note += "; make -O0 %ss" % mk.group(2)
        v = re.search(r"__SMOKE_VERSION__(.*)", text)
        if not v or v.group(1).strip() != "same":
            return True, "--version differs from Node's: %s" % (v.group(1).strip() if v else "(no output)"), ""
        note += "; --version same as Node's"
    return True, "", note


def profiles(tmp, timeout):
    """The generated C must not depend on how tsn itself was built: the release profile's tsn (built on the side, TSN_BUILD_OUT)
    against the worktree's (gate profile) on tests/v2 and the gate programs, byte for byte (tools/v2-samec.sh). Returns
    (ok_infra, failure or "", note). (12-09: a cache keyed by addresses gave contracts only in the release build.)"""
    t = time.time(); rel = os.path.join(tmp, "tsn-release")
    env = dict(os.environ, TSN_BUILD_OUT=rel)
    p = subprocess.run(["bash", os.path.join(TOOLS, "remote-build.sh"), "--release"], cwd=TSN, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                       text=True, env=env, timeout=timeout + 300)
    if p.returncode or not os.path.exists(rel):
        return False, "", "profiles: release build failed (rc %d): %s" % (p.returncode, " / ".join(p.stdout.strip().split("\n")[-3:]))
    try:
        p = subprocess.run(["bash", os.path.join(TOOLS, "v2-samec.sh"), rel], cwd=TSN, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                           text=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        return False, "", "profiles: tools/v2-samec.sh timed out"
    r = re.search(r"same C: (\d+), different: (\d+)", p.stdout)
    log("profiles: rc %d in %ds" % (p.returncode, time.time() - t))
    if not r:
        return False, "", "profiles: tools/v2-samec.sh did not report (rc %d): %s" % (p.returncode, " / ".join(p.stdout.strip().split("\n")[-3:]))
    if r.group(2) != "0":
        diffs = re.findall(r"^DIFF (\S+)", p.stdout, re.M)
        return True, "%s program(s) get other C from the release tsn than from the gate profile's: %s" % (r.group(2), ", ".join(diffs[:10])), ""
    return True, "", "same C from the release and gate-profile tsn: %s programs" % r.group(1)


def determinism(tmp, timeout):
    """The generated C must not depend on thread timing: the worktree's tsn compiles every tests/v2 program twice
    (tools/v2-detc.sh -n 2), byte for byte, and once more with the lib directory at another path (the C must not depend on
    where tsn is installed). Returns (ok_infra, failure or "", note). (12-09: emit_c.rs `mixed` cached BoxF64
    sources per LFunc address in a thread-local, so 70 of 442 programs got other C from run to run.)"""
    t = time.time()
    try:
        p = subprocess.run(["bash", os.path.join(TOOLS, "v2-detc.sh"), "-n", "2"], cwd=TSN, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                           text=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        return False, "", "determinism: tools/v2-detc.sh timed out"
    r = re.search(r"same C in all \d+ runs: (\d+), different: (\d+)", p.stdout)
    log("determinism: rc %d in %ds" % (p.returncode, time.time() - t))
    if not r:
        return False, "", "determinism: tools/v2-detc.sh did not report (rc %d): %s" % (p.returncode, " / ".join(p.stdout.strip().split("\n")[-3:]))
    if r.group(2) != "0":
        diffs = re.findall(r"^DIFF (\S+)", p.stdout, re.M)
        return True, "%s program(s) get other C from a second compile by the same tsn: %s" % (r.group(2), ", ".join(diffs[:10])), ""
    mv = re.search(r"other C with the lib directory elsewhere: (\d+)", p.stdout)
    if mv and mv.group(1) != "0":
        moved = re.findall(r"^MOVE (\S+)", p.stdout, re.M)
        return True, "%s program(s) get other C when the lib directory is at another path: %s" % (mv.group(1), ", ".join(moved[:10])), ""
    return True, "", "the same C twice%s: %s programs" % (", and with the lib directory elsewhere" if mv else "", r.group(1))


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser(add_help=False)
    ap.add_argument("--update", action="store_true")
    ap.add_argument("--no-build", action="store_true")
    ap.add_argument("--no-try", action="store_true")
    ap.add_argument("--from-tsv", default="")
    ap.add_argument("--machines", type=int, default=int(os.environ.get("TSN_V2GATE_MACHINES", "12")))
    ap.add_argument("--try-machine", default="")
    ap.add_argument("--timeout", type=int, default=900)
    ap.add_argument("--keep", default="")
    ap.add_argument("--flaky-out", default="")
    ap.add_argument("--pass-file", default=PASS_FILE)
    ap.add_argument("--base", default="")
    ap.add_argument("--extra-opt", default=os.environ.get("TSN_V2GATE_EXTRA", "eager,checkproofs"))
    ap.add_argument("--extra-sample", type=int, default=10)
    ap.add_argument("--no-extra", action="store_true")
    ap.add_argument("--no-pi", action="store_true")
    ap.add_argument("--pi-gen-only", action="store_true")
    ap.add_argument("--no-profiles", action="store_true")
    ap.add_argument("--no-determinism", action="store_true")
    ap.add_argument("-h", "--help", action="store_true")
    a = ap.parse_args()
    if a.help:
        print(open(os.path.join(TOOLS, "v2-gate.sh")).read().split("set -eu")[0]); return 0
    pass_path = os.path.join(TSN, a.pass_file) if not os.path.isabs(a.pass_file) else a.pass_file
    head, plist = read_list(pass_path)
    _, known_flaky = read_list(os.path.join(TSN, FLAKY_FILE))
    known_flaky = set(known_flaky)
    pset = set(plist)
    tmp = a.keep or tempfile.mkdtemp(prefix="v2gate-")
    os.makedirs(tmp, exist_ok=True)
    errors = []
    try:
        # the binary tests/v2 runs is the worktree's target/release/tsn: bring it up to date (no-op when nothing changed;
        # the merge queue has just built it with the same profile)
        if not a.no_build and not (a.no_try and a.from_tsv):
            t = time.time()
            p = subprocess.run(["bash", os.path.join(TOOLS, "remote-build.sh")], cwd=TSN, stdout=subprocess.PIPE,
                               stderr=subprocess.STDOUT, text=True)
            if p.returncode:
                print(p.stdout[-3000:]); print("ERROR: remote build failed"); print("wall time: %ds   FAILED" % (time.time() - T0)); return 2
            log("remote build ok in %ds" % (time.time() - t))
        ex = cf.ThreadPoolExecutor(6)
        xopt = "" if a.no_extra else a.extra_opt
        xenv = {"TSN_V2_OPT": xopt}
        # the second mode (default `eager,checkproofs`: elements kinds with every transition taken, and every proof
        # checked at run time — docs/design-v2-ir.md §3.5): tests/v2 in full on another machine,
        # and a stable sample of the corpus (--extra-sample percent by name hash, tests/shard.sh) on 2 machines, in parallel
        fxc = ex.submit(corpus, tmp, "extra", ["--no-build", "--machines", "2", "--sample", str(a.extra_sample)], a.timeout, xenv) \
            if xopt and not a.from_tsv else None
        fxt = ex.submit(tests_v2, tmp, a.timeout, "", xopt, 1) if xopt and not a.no_try else None
        fc = None
        if not a.from_tsv:
            fc = ex.submit(corpus, tmp, "corpus", ["--no-build", "--machines", str(a.machines)] if a.no_build else
                           ["--machines", str(a.machines)], a.timeout)
        ft = None if a.no_try else ex.submit(tests_v2, tmp, a.timeout, a.try_machine)
        pi_opt = os.environ.get("TSN_V2GATE_PI_OPT", os.environ.get("TSN_V2_OPT", ""))
        fpi = None if a.no_pi or a.from_tsv else ex.submit(pi_smoke, tmp, a.timeout, pi_opt, not a.pi_gen_only)
        fpr = None if a.no_profiles or a.no_try or a.no_build else ex.submit(profiles, tmp, a.timeout)
        fdt = None if a.no_determinism or a.no_try else ex.submit(determinism, tmp, a.timeout)
        if fc:
            rc, recs, text = fc.result()
            if rc:
                errors.append("tools/v2-corpus.sh failed (rc %d): %s" % (rc, " / ".join(
                    l for l in text.strip().split("\n")[-4:])))
        else:
            recs = parse_tsv(a.from_tsv)
            if not recs: errors.append("no records in %s" % a.from_tsv)
        tr = ft.result() if ft else (True, {}, {}, [], "")
        if not tr[0]: errors.append(tr[4])

        # ---- the corpus against the list (tests/v2 entries, `tests/v2/<name>`, are judged below)
        TV2 = "tests/v2/"
        cset = {k for k in pset if not k.startswith(TV2)}
        vset = {k[len(TV2):] for k in pset if k.startswith(TV2)}
        suites = sorted({k.split("/", 1)[0] for k in cset} | {k.split("/", 1)[0] for k in recs})
        exist = {s: set(vc.cases_of(s, TSN)) for s in suites}
        gone = sorted(k for k in cset if k.split("/", 1)[1] not in exist.get(k.split("/", 1)[0], set()))
        missing = sorted(k for k in cset if k not in recs and k not in gone)
        if missing and recs:
            errors.append("%d listed program(s) have no result: %s" % (len(missing), ", ".join(missing[:10])))
        failed1 = sorted(k for k in cset if k in recs and recs[k][0] != "P")
        new = sorted(k for k, v in recs.items() if v[0] == "P" and k not in cset)
        retry = {}
        if failed1 and len(failed1) <= RETRY_MAX and not errors:
            names = sorted({k.split("/", 1)[1] for k in failed1})
            suites_f = sorted({k.split("/", 1)[0] for k in failed1})
            rc, r2, text = corpus(tmp, "retry", ["--no-build", "--machines", "2", "--sample", "0", "--pick", ",".join(names),
                                                 "--suites", ",".join(suites_f)], a.timeout)
            if rc: errors.append("re-run of the failing listed programs failed (rc %d): %s" % (rc, text.strip().split("\n")[-1:]))
            for k in failed1:
                if k in r2: retry[k] = r2[k]
                elif not rc: errors.append("re-run: no result for %s" % k)
        regress, flaky, kflaky = [], [], []
        for k in failed1:
            s1 = recs[k]; s2 = retry.get(k)
            if s2 and s2[0] == "P": flaky.append((k, s1, s2))
            elif k in known_flaky: kflaky.append((k, s1, s2))
            else: regress.append((k, s1, s2))

        # ---- tests/v2: a listed test must keep passing, a test that is new vs the base must pass; a test that already
        # existed at the base and is not listed (it failed there) only gets a note
        _, t1, t2, tnames, _ = tr
        tfail, tflaky, told = [], [], []
        if not a.no_try:
            base = a.base or git(["merge-base", "HEAD", "master"])
            for n in sorted(t1):
                if t1[n][0]: continue
                if n in t2 and t2[n][0]: tflaky.append((n, t1[n])); continue
                res = t2.get(n, t1[n])
                if "tests/v2/" + n in known_flaky: kflaky.append(("tests/v2/" + n, ("F", res[1]), None))
                elif n == PRECHECK or n in vset or (base and not v2_test_at(base, n)): tfail.append((n, res, n in vset))
                else: told.append((n, res))
            tmiss = [n for n in tnames if n not in t1] if tr[0] else []
            if tmiss: errors.append("tests/v2: no result for %s" % ", ".join(tmiss[:10]))
            gone += sorted(TV2 + n for n in vset if n not in tnames) if tr[0] and PRECHECK not in tnames else []
            new += sorted(TV2 + n for n in t1 if t1[n][0] and n not in vset)

        # ---- the second mode: a listed program that passes in the first run must pass in this mode too (re-run once, same rule)
        xregress, xflaky, xtfail, xnote = [], [], [], ""
        if fxc:
            rc, xrecs, text = fxc.result()
            if rc: errors.append("tools/v2-corpus.sh (TSN_V2_OPT=%s, sample) failed (rc %d): %s" % (xopt, rc, " / ".join(
                text.strip().split("\n")[-4:])))
            xf1 = sorted(k for k in cset if k in xrecs and xrecs[k][0] != "P" and recs.get(k, ("P",))[0] == "P")
            xretry = {}
            if xf1 and len(xf1) <= RETRY_MAX and not rc:
                rc2, xretry, text = corpus(tmp, "extra-retry", ["--no-build", "--machines", "2", "--sample", "0", "--pick",
                                           ",".join(sorted({k.split("/", 1)[1] for k in xf1})), "--suites",
                                           ",".join(sorted({k.split("/", 1)[0] for k in xf1}))], a.timeout, xenv)
                if rc2: errors.append("re-run (TSN_V2_OPT=%s) failed (rc %d)" % (xopt, rc2))
            for k in xf1:
                s2 = xretry.get(k)
                if s2 and s2[0] == "P": xflaky.append(k)
                elif k in known_flaky: kflaky.append((k, xrecs[k], s2))
                else: xregress.append((k, xrecs[k], s2))
            xnote = "%d sampled programs, %d pass, %d listed checked" % (len(xrecs), sum(1 for v in xrecs.values() if v[0] == "P"),
                                                                       sum(1 for k in cset if k in xrecs))
        if fxt:
            ok, x1, x2, xnames, note = fxt.result()
            if not ok: errors.append("tests/v2 (TSN_V2_OPT=%s): %s" % (xopt, note))
            base = a.base or git(["merge-base", "HEAD", "master"])
            for n in sorted(x1):
                if x1[n][0] or (n in x2 and x2[n][0]): continue
                if n in t1 and not t1[n][0]: continue      # fails in the first mode too: judged there
                res = x2.get(n, x1[n])
                if "tests/v2/" + n in known_flaky: continue
                if n == PRECHECK or n in vset or (base and not v2_test_at(base, n)): xtfail.append((n, res))
            xnote += "%stests/v2: %d tests, %d passed" % ("; " if xnote else "", len(xnames), sum(1 for v in x1.values() if v[0]))
        bad_x = bool(xregress or xtfail)
        pi_fail, pi_note = "", ""
        if fpi:
            ok, pi_fail, pi_note = fpi.result()
            if not ok: errors.append(pi_note)

        pr_fail, pr_note = "", ""
        if fpr:
            ok, pr_fail, pr_note = fpr.result()
            if not ok: errors.append(pr_note)
        dt_fail, dt_note = "", ""
        if fdt:
            ok, dt_fail, dt_note = fdt.result()
            if not ok: errors.append(dt_note)

        # ---- report (the layout of tools/remote-gate.sh: summary block, `   FAIL  ` lines, notes, `wall time: ... OK|FAILED`)
        bad = bool(regress or tfail or bad_x or pi_fail or pr_fail or dt_fail)
        print("\n===== v2 gate summary =====")
        npass = sum(1 for v in recs.values() if v[0] == "P")
        print("v2 corpus: %d programs, %d pass; %s: %d listed, %d regressed, %d flaky (passed on re-run); "
              "%d new passes not in the list, %d listed no longer exist (corpus and tests/v2)"
              % (len(recs), npass, a.pass_file, len(cset), len(regress), len(flaky), len(new), len(gone)))
        if not a.no_try:
            print("tests/v2: %d tests (%d listed), %d passed; failing: %d listed or new (fail the gate), %d already failing at the "
                  "base, %d flaky (passed on re-run)" % (len(tnames), len(vset), sum(1 for v in t1.values() if v[0]), len(tfail),
                                                       len(told), len(tflaky)))
        if fpi:
            print("pi smoke (cli.ts, TSN_V2_OPT=%s): %s" % (pi_opt, "FAILED" if pi_fail else pi_note))
        if pi_fail:
            print("   FAIL  pi/cli.ts (smoke): %s" % pi_fail[:400])
        if fpr:
            print("profiles (release vs gate-profile tsn, tools/v2-samec.sh): %s" % ("FAILED" if pr_fail else pr_note))
        if pr_fail:
            print("   FAIL  profiles: %s" % pr_fail[:400])
        if fdt:
            print("determinism (the same tsn twice, tools/v2-detc.sh): %s" % ("FAILED" if dt_fail else dt_note))
        if dt_fail:
            print("   FAIL  determinism: %s" % dt_fail[:400])
        if failed1 and len(failed1) > RETRY_MAX:
            print("note: %d listed programs fail; not re-run (more than %d is no flakiness)" % (len(failed1), RETRY_MAX))
        for k, s1, s2 in regress:
            s = s2 or s1
            print("   FAIL  %s: P→%s: %s" % (k, st_name(s[0]), s[1][:300]))
            if s2 and s2 != s1: print("         (first run: %s: %s)" % (st_name(s1[0]), s1[1][:200]))
        for n, (ok, why, lines), listed in tfail:
            print("   FAIL  tests/v2/%s: %s→fail (%s)%s" % (n, "pass" if listed else "new test", why, (": " + lines[0][:200]) if lines else ""))
            for l in lines[1:8]: print("         " + l[:200])
        if xopt and (fxc or fxt):
            print("second mode TSN_V2_OPT=%s: %s; %d regressed, %d flaky" % (xopt, xnote, len(xregress) + len(xtfail), len(xflaky)))
        for k, s1, s2 in xregress:
            s = s2 or s1
            print("   FAIL  %s [%s]: P→%s: %s" % (k, xopt, st_name(s[0]), s[1][:300]))
        for n, (ok, why, lines) in xtfail:
            print("   FAIL  tests/v2/%s [%s]: fail (%s)%s" % (n, xopt, why, (": " + lines[0][:200]) if lines else ""))
            for l in lines[1:8]: print("         " + l[:200])
        for k in xflaky:
            print("   FLAKY (failed, passed on re-run)  %s [%s]" % (k, xopt))
        for k, s1, s2 in flaky:
            print("   FLAKY (failed, passed on re-run)  %s: first %s: %s" % (k, st_name(s1[0]), s1[1][:200]))
        for n, (ok, why, lines) in tflaky:
            print("   FLAKY (failed, passed on re-run)  tests/v2/%s (%s)" % (n, why))
        for k, s1, s2 in kflaky:
            print("   KNOWN FLAKY (%s, does not fail the gate)  %s: %s" % (FLAKY_FILE, k, (s2 or s1)[1][:200]))
        for n, (ok, why, lines) in told:
            print("   failing at the base too (not listed, does not fail the gate)  tests/v2/%s (%s)%s" % (
                n, why, (": " + lines[0][:120]) if lines else ""))
        if gone:
            print("note: %d listed program(s) no longer exist (--update drops them): %s" % (len(gone), ", ".join(gone[:10])))
        if new:
            print("note: %d program(s) pass but are not in %s (tools/v2-gate.sh --update adds them): %s%s" % (
                len(new), a.pass_file, ", ".join(new[:15]), " ..." if len(new) > 15 else ""))
        cands = sorted([k for k, _, _ in flaky] + ["tests/v2/%s" % n for n, _ in tflaky])
        if cands:
            print("flaky candidates for %s (not written; add by hand if they recur):" % FLAKY_FILE)
            for c in cands: print("  " + c)
            if a.flaky_out:
                with open(a.flaky_out, "a") as f:
                    for c in cands: f.write("%s\t%s\n" % (time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), c))
        for e in errors: print("ERROR: " + e)
        rc = 2 if errors else (1 if bad else 0)
        if a.update:
            if rc == 0:
                keep = [k for k in plist if k not in gone]
                write_list(pass_path, head, keep + new)
                print("updated %s: +%d new, -%d gone, %d entries" % (a.pass_file, len(new), len(gone), len(set(keep + new))))
            else:
                print("%s not updated: the gate did not pass" % a.pass_file)
        print("v2 gate wall time: %ds   %s" % (time.time() - T0, "OK" if rc == 0 else "FAILED"))
        return rc
    finally:
        if not a.keep: shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    import signal
    def _term(*_): raise KeyboardInterrupt()
    for sg in (signal.SIGTERM, signal.SIGHUP): signal.signal(sg, _term)
    try:
        rc = main()
        sys.exit(rc)
    except KeyboardInterrupt:
        for p in children: stop_child(p)
        for c in list(tries): c()
        print("ERROR: interrupted", flush=True); os._exit(2)     # (not sys.exit: it would wait for the threads)
    except Exception as e:          # API / machine trouble: infrastructure, never a verdict on the code
        import traceback; traceback.print_exc()
        print("ERROR: %s: %s" % (type(e).__name__, e)); print("v2 gate wall time: %ds   FAILED" % (time.time() - T0)); sys.exit(2)
