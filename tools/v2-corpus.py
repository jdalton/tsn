#!/usr/bin/env python3
"""Implementation of tools/v2-corpus.sh (usage is documented at the top of that file).

Runs the whole tests/cases* corpus through the v2 pipeline (`TSN_V2=1 tsn build`) on the remote machine pool and counts, per
program, whether it passes and — when it does not — why. The reference outputs are the ones the v1 gate compares against
(tools/remote-gate.py, tests/run*.sh): Node with the same flags/env, or the case's .expect/expected.txt/expect.txt file. The
per-case work runs in tools/v2-corpus-run.sh on the machines; this file builds tsn, prepares the machines, shards the corpus,
parses the one-record-per-case output and writes the report.

Sharding: shard k of n runs the cases whose name hashes to slice k (tests/shard.sh), all suites, `--jobs` processes taking the next
unclaimed case each (tests/shard.sh TSN_CLAIM_DIR); a machine runs one shard at a time under the gate's machine lock, and the test
tree it works in is a copy of the per-worktree mirror (delta-synced from the local worktree).

The tsn binary: pushed to each machine as this run's own file (<mirror>.bin/tsn-<tag>.gz; a machine the push failed for leaves
the run) and checked by sha256 before a shard runs on it: a binary that is not this run's fails the machine's setup loudly
(ERROR: ... __STALE_BIN__). The check of the check: TSN_V2_CORPUS_TEST_STALE=first tools/v2-corpus.sh --no-build --sample 0
--pick <two cases> --machines 3 must report that ERROR for the first machine and run the cases on the others.
"""
import argparse, concurrent.futures as cf, glob, hashlib, importlib.util, os, random, re, shlex, subprocess, sys, threading, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ibx, remote_build
from ibx import log


def _load(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)
    return mod


# tools/remote-gate.py: the machine pool, the @types/node cache and the gate's machine lock / idle rules (shared, not copied)
rg = _load("remote_gate", os.path.join(os.path.dirname(os.path.abspath(__file__)), "remote-gate.py"))

TSN = ibx.TSN
GATE = rg.GATE
FIXED = GATE + "/cur"                     # stable work-tree path on a machine (same idea as the gate: cacheable C paths)
WT = rg.WT
MIRROR = "%s/v2c/m-%s" % (GATE, WT)       # our own mirror: the gate's SRC_MEMBERS differ, sharing would re-sync every time
BINDIR = MIRROR + ".bin"
BINS = [("tsn", "target/release/tsn")]
SUITES = "cases cases-node cases-async cases-npm cases-multi cases-multi-extra cases-reject cases-async-edge cases-net".split()
JOBS = 16
MAX_MACHINES = 16

CATS = [("P", "pass"), ("U", '"v2: X not supported yet"'), ("C", "C compile failed"), ("D", "output differs"), ("X", "crash"),
        ("T", "timeout"), ("F", "refused by the shared front end (v1 refuses it too)"), ("B", "tsn build failed (other)"),
        ("R", "rejected as expected"), ("V", "rejected, other message"), ("N", "not rejected (should have been)"),
        ("K", "not counted (skipped / v1-only semantics)")]
REJECT_SUITES = ("cases-reject",)


# ---------------------------------------------------------------- local inputs
def corpus_files(tsn=TSN):
    """{relpath: local path} of what a corpus machine needs: the test tree, the library sources (lib/: the compiler resolves
    an npm package to lib/npm/_src/<package> and `tsn:reflect` to lib/tsn/reflect.ts) and the v2 runtime headers (rt).
    Without lib/ the front end cannot find those declarations and every such case would look like a type error."""
    files = ibx.walk(tsn, ["tests", "lib", "rt", "tools/v2-corpus-run.sh", "tools/cc-cache.sh", "tools/v2-libs.sh", "tools/v2-rt-obj.sh"], exclude=rg.SRC_EXCLUDE)
    # the static libraries of link sets (tools/v2-libs.sh): icu/'s, built by tools/remote-build.sh --all
    icu = os.path.join(tsn, "icu/target/release/libtsn_icu.a")
    if os.path.isfile(icu):
        files["icu/target/release/libtsn_icu.a"] = icu
    net = os.path.join(tsn, "net/target/release/libtsn_net.a")   # link set "net" (node:tls, fetch)
    if os.path.isfile(net):
        files["net/target/release/libtsn_net.a"] = net
    return files


def cases_of(suite, tsn=TSN):
    """The case names of a suite, enumerated exactly as tools/v2-corpus-run.sh enumerates them (for totals and to spot missing
    shards)."""
    t = os.path.join(tsn, "tests")
    def names(pat):
        return sorted(os.path.basename(p)[:-3] for p in glob.glob(os.path.join(t, pat)) if os.path.isfile(p))
    def dirs(pat):
        return sorted(os.path.basename(p[:-1]) for p in glob.glob(os.path.join(t, pat)) if os.path.isfile(os.path.join(p, "main.ts")))
    if suite == "cases": return names("cases/*.ts")
    if suite in ("cases-async", "cases-async-edge", "cases-net"): return names("%s/*.ts" % suite)
    if suite in ("cases-multi", "cases-multi-extra", "cases-npm"): return dirs("%s/*/" % suite)
    if suite == "cases-node": return sorted(set(names("cases-node/*.ts")) | set(dirs("cases-node/*/")))
    if suite == "cases-reject": return sorted(set(names("cases-reject/*.ts")) | set(dirs("cases-reject/*/")))
    return []


def src_size(suite, name, tsn=TSN):
    """Bytes of the program's source (for "the shortest examples" of a failure class)."""
    t = os.path.join(tsn, "tests", suite)
    for cand in (os.path.join(t, name + ".ts"), os.path.join(t, name, "main.ts")):
        try:
            return os.path.getsize(cand)
        except OSError:
            pass
    return -1


# ---------------------------------------------------------------- the per-shard remote job
def job_script(run, k, n, suites, types, jobs, shard, quick):
    return r"""# one shard of the v2 corpus: `jobs` processes share every suite's slice, each taking the next unclaimed case
R=%(run)s; F=%(fixed)s; O=$R/out/%(k)d; rm -rf $O; mkdir -p $O; echo __STARTED__
export PATH=/data/home/node24/bin:$PATH TSN_TYPES_NODE=%(types)s ASAN_OPTIONS=detect_leaks=0
export TSN_EXE_CACHE=%(exe)s TSN_SHARD=%(shard)s TSN=%(fixed)s/w TSN_V2_WORK=.work-v2corpus
%(quick)s
%(opt)s
[ -n "${TSN_V2_TYPES:-}" ] && export TSN_V2_TYPES_STATS=$O/ty-st.txt TSN2_TYPES_OUT=$O/ty-run.txt
# the marker is dated 5.5 h back: the idle checks (-mmin -360) drop it 30 minutes after its last refresh, so refresh it
( M=/data/home/.tsn-active/%(tag)s; while [ -e $M ]; do touch -c -d '330 minutes ago' $M; sleep 300; done ) > /dev/null 2>&1 9>&- & KEEP=$!; PIDS=
for j in $(seq 0 $((%(jobs)d - 1))); do
  ( for s in %(suites)s; do TSN_CLAIM_DIR=$O/claim "$TSN/tools/v2-corpus-run.sh" $s; done > $O/c.$j.txt 2> $O/c.$j.err ) & PIDS="$PIDS $!"
done
wait $PIDS; kill $KEEP 2>/dev/null
cat $O/c.*.txt 2>/dev/null
# count mode: the check points by kind (status kind number), the mismatches
if [ "${TSN_V2_TYPES:-}" = count ] || [ "${TSN_V2_TYPES:-}" = report ]; then
  awk '{ n[$1 " " $2]++ } END { for (k in n) print "__TYPES__ st " k " " n[k] }' $O/ty-st.txt
  awk '$1 == "S" { n[$2]++ } END { for (k in n) print "__TYPES__ ran " k " " n[k] }' $O/ty-run.txt
  grep '^M ' $O/ty-run.txt | sed "s|$TSN/||; s|^|__TYPES__ |"
fi
echo __DONE__
""" % dict(opt=" ".join("export %s=%s;" % (v, shlex.quote(os.environ[v])) for v in ("TSN_V2_OPT", "TSN_V2_CFLAGS", "TSN2_GC_STRESS", "TSN_V2_TYPES", "TSN_V2_TYPES_KINDS") if v in os.environ), run=run, fixed=FIXED, k=k, types=types, jobs=jobs, suites=" ".join(suites), shard=shard,
           exe="%s/exe-cache" % GATE, quick=quick, tag=run.rsplit("run-v2c-", 1)[-1])


class Corpus:
    def __init__(self, a):
        self.a = a
        self.cl = ibx.Client()
        self.tag = "v2c-%d-%x" % (os.getpid(), random.randrange(1 << 20))
        self.run = "%s/run-v2c-%s" % (GATE, self.tag)
        self.pending = []
        self.inflight = 0
        self.active = set()
        self.released = {}
        self.pool = None           # the executor of the prepares (cleanup)
        self.marked = {}           # machine id -> machine: our marker may be there (dropped by release, at the latest at exit)
        self.results = {}          # shard -> {(suite, name): (status, detail)}
        self.lock = threading.Lock()
        self.errors = []
        self.stop = False
        self.rsynced = {}          # machine id -> the fixed tree is ours and ready
        self.bin_src = {}
        self.nshards = 0
        self.types = None
        self.types_path = ""

    # ---- prepare one machine: wake, delta-sync the test tree into the mirror, type declarations, node/gcc check
    def prepare(self, m, files, types):
        mid = m["id"]; cl = self.cl
        self.marked[mid] = m
        cl.ensure_running(mid, m.get("state"), quiet=True)
        mir = ibx.Mirror(cl, mid, MIRROR, files, seed=GATE + "/m-_seed")
        follow = ("mkdir -p /data/home/.tsn-active; touch -d '330 minutes ago' /data/home/.tsn-active/%s; " % self.tag + rg.cache_check(types, None) +
                  "[ -x /data/home/node24/bin/node ] && echo __NODE__; command -v gcc >/dev/null && echo __GCC__; "
                  "echo __FREE__$(df -BG --output=avail /data | tail -1 | tr -dc 0-9); "
                  "find %s -maxdepth 3 -name 'run-v2c-*' -mmin +240 -exec rm -rf {} + 2>/dev/null; "
                  # this run's binary stays until the run's end; the untagged name of older tools only in this worktree's dir (another
                  # worktree's corpus run may still use its own)
                  "rm -f %s/tsn.gz; find %s/v2c -maxdepth 2 -path '*.bin/tsn-*.gz' -mmin +360 -delete 2>/dev/null; true" % (GATE, BINDIR, GATE))
        t = time.time()
        rc, out, err = mir.sync(follow=follow, timeout=600)
        if rc:
            self.errors.append("sync to %s failed: %s" % (m["name"], (out + err).strip()[-300:])); return False
        free = re.search(r"__FREE__(\d+)", out)
        if free and int(free.group(1)) < 3:
            self.errors.append("machine %s: /data has only %s GB free" % (m["name"], free.group(1))); return False
        if "__NODE__" not in out:      # node 24 (the version the reference outputs are made with)
            cl.exec(mid, "flock %s/boot.lock sh -c '[ -x /data/home/node24/bin/node ] || { mkdir -p /data/home/node24 && "
                         "curl -sSfL https://nodejs.org/dist/v%s/node-v%s-linux-x64.tar.xz | tar xJ -C /data/home/node24 "
                         "--strip-components=1; }'" % (GATE, rg.NODE_VER, rg.NODE_VER), 300)
        ls = re.search(r"__LSEED__(\S*)", out)
        rg.push_caches(cl, mid, types, None, "__T__" in out, True, self.tag, ls.group(1) if ls else "")
        log("%s ready (synced %d KB in %.1fs)" % (m["name"], mir.sent // 1024, time.time() - t))
        return True

    # ---- the shard queue: a machine takes the next shard nobody claimed
    def put(self, k):
        with self.lock: self.pending.append(k)

    def claim(self):
        with self.lock:
            if not self.pending: return None
            k = min(self.pending); self.pending.remove(k); self.inflight += 1
            return k

    def work(self, m):
        mid = m["id"]; cl = self.cl
        while not self.stop:
            k = self.claim()
            if k is None:
                if mid not in self.released: self.release(m, keep_bin=True)
                with self.lock: inflight = self.inflight
                if not inflight: return
                time.sleep(2); continue
            try:
                if self.one_shard(m, k) is False: return
            finally:
                with self.lock: self.inflight -= 1

    def one_shard(self, m, k):
        mid = m["id"]; cl = self.cl
        st = "%s/s%d" % (self.run, k)
        quick = ""
        if self.a.sample >= 0 or self.a.pick:
            quick = "export TSN_QUICK=1 TSN_SAMPLE=%d TSN_PICK=%s" % (max(0, self.a.sample), shlex.quote(self.a.pick))
        body = job_script(self.run, k, self.nshards, self.a.suites, self.types_path, self.a.jobs,
                          "%d/%d" % (k, self.nshards), quick)
        lockw = "flock -n 9" if not self.a.pinned else "flock -w 1200 9"
        script = (("exec 9>%s/machine.lock; " % GATE + lockw + " || { echo __BUSY__; exit 75; }\n"
                   "ps -o sid= -p $$ > %(r)s/sid.%(k)d\n"
                   "if [ \"$(cat %(f)s/owner 2>/dev/null)\" != %(tag)s ] || [ ! -e %(f)s/ready ]; then "
                   "{ [ ! -e %(f)s ] || { mv %(f)s %(f)s.old.$$ && { rm -rf %(f)s.old.$$ 9>&- & }; }; } && mkdir -p %(f)s && "
                   "flock -s %(mir)s.sync.lock cp -a %(mir)s %(f)s/w && { %(bins)s } && echo %(tag)s > %(f)s/owner && touch %(f)s/ready "
                   "|| { echo __SETUP_FAILED__; exit 76; }; fi\n"
                   "%(body)s\n"
                   ) % dict(r=self.run, f=FIXED, tag=self.tag, mir=MIRROR, bins=self.bin_src.get(mid, "true;"), body=body, k=k))
        lines = []
        def on_out(s):
            for line in s.split("\n"):
                if line == "__STARTED__":
                    log("shard %d/%d running on %s" % (k, self.nshards, m["name"]))
                elif line.startswith("__FIN__ "):
                    log("shard %d on %s: %s finished" % (k, m["name"], line.split()[1]))
        rc, text = ibx.run_detached(cl, mid, st, script, on_out=on_out, timeout=self.a.timeout, prefix="mkdir -p %s" % self.run)
        if rc == 75 or "__BUSY__" in text[:300]:
            if self.a.pinned: self.errors.append("pinned machine %s stayed busy for 20 min" % m["name"]); return False
            self.put(k); time.sleep(4 + random.random() * 4)
            if time.time() - self.t0 > self.a.timeout: self.errors.append("timeout waiting for a free machine"); self.stop = True
            return
        if rc == 76:
            self.errors.append("setting up the run dir on %s failed: %s" % (m["name"], text.strip()[-300:])); self.put(k); return False
        if rc == 124:
            self.errors.append("timeout in shard %d on %s" % (k, m["name"]))
            cl.exec(mid, "for f in %s/sid.*; do [ -f $f ] && pkill -s $(tr -dc 0-9 < $f); done 2>/dev/null; true" % self.run, 20)
            return False
        got = {}
        for line in text.split("\n"):
            mm = re.match(r"^__CASE__\t([^\t]*)\t([^\t]*)\t([^\t]*)\t?(.*)$", line)
            if mm:
                got[(mm.group(1), mm.group(2))] = (mm.group(3), mm.group(4).strip())
        if os.environ.get("TSN_V2_TYPES"):      # src/types.rs: the records go to the file TSN_V2_TYPES_LOG
            with self.lock, open(os.environ.get("TSN_V2_TYPES_LOG", "/dev/stderr"), "a") as tl:
                tl.writelines(l[10:] + "\n" for l in text.split("\n") if l.startswith("__TYPES__ "))
        if "__DONE__" not in text:
            self.errors.append("shard %d on %s ended without its done marker (rc %d): %s"
                               % (k, m["name"], rc, "\n".join(l for l in text.split("\n") if l and not l.startswith("__"))[-400:]))
        log("shard %d/%d on %s: %d cases" % (k, self.nshards, m["name"], len(got)))
        with self.lock: self.results[k] = got
        return True

    # ---- release: kill what is left of our shards, remove the run dir; free the fixed tree if it is ours; suspend when idle
    # (keep_bin: a machine idle while other shards still run keeps this run's binary: a shard put back later may come to it)
    def release(self, m, kill=True, keep_bin=False):
        mid = m["id"]; cl = self.cl
        cmd = ("%srm -rf %s %s.* %s; exec 9>%s/machine.lock; flock -n 9 && [ \"$(cat %s/owner 2>/dev/null)\" = %s ] && "
               "mv %s %s.old.$$ && { rm -rf %s.old.$$ 9>&- & }; exec 9>&-; rm -f /data/home/.tsn-active/%s; %s"
               % (("%s; " % rg.kill_sh(self.run)) if kill else "", self.run, self.run, "" if keep_bin else "%s/tsn-%s.gz" % (BINDIR, self.tag), GATE, FIXED, self.tag, FIXED, FIXED, FIXED,
                  self.tag, rg.IDLE_SH))
        rc, out, _ = cl.exec(mid, cmd, 60, wake=False)
        st = out.strip().split("\n")[-1] if out.strip() else "unreachable"
        with self.lock: self.released[mid] = st
        if st == "idle": cl.suspend(mid)

    # every way out (an error before the shards started, SIGTERM / SIGINT / SIGHUP): no marker of ours stays behind
    def cleanup(self):
        self.stop = True
        if self.pool: self.pool.shutdown(wait=True, cancel_futures=True)     # a prepare still running would set its marker again
        left = [m for mid, m in self.marked.items() if mid not in self.released]
        if not left: return
        def one(m):
            try: self.release(m)
            except Exception as e: log("cleanup on %s: %s" % (m.get("name"), e))
        with cf.ThreadPoolExecutor(len(left)) as ex: list(ex.map(one, left))


# ---------------------------------------------------------------- report
def cluster(records, only=("U",)):
    out = {}
    for (suite, name), (st, detail) in records.items():
        if st in only: out.setdefault(detail, []).append((suite, name))
    return out


def examples(items, n=3):
    """The n shortest programs of a class, shortest first (source bytes, then name)."""
    return sorted(items, key=lambda x: (src_size(*x), x))[:n]


def _all_line(items, n=40):
    """The first n programs of a class, shortest first (the smallest reproductions), then the count of the rest."""
    items = sorted(items, key=lambda x: (src_size(*x), x))
    return ("All (shortest %d): " % min(n, len(items)) + ", ".join(fmt_item(i) for i in items[:n]) +
            (" … (%d more; `tools/v2-corpus.sh --pick <name> --suites <suite>` reproduces one)" % (len(items) - n) if len(items) > n else ""))


def fmt_item(item, with_size=False):
    suite, name = item
    s = "%s/%s" % (suite, name) if suite not in ("cases",) else name
    return "%s (%d B)" % (s, src_size(*item)) if with_size else s


def status_table(records, suites):
    tot = {c: 0 for c, _ in CATS}
    per = {s: {c: 0 for c, _ in CATS} for s in suites}
    for (suite, name), (st, detail) in records.items():
        if st not in tot: st = "B"
        tot[st] += 1
        if suite in per: per[suite][st] += 1
    return tot, per


# ---------------------------------------------------------------- pi (a real program, not a test case)
PI_TSCONFIG = "tools/pi/tsconfig.tsn-cli.json"      # what tools/pi/cli-build.sh builds with v1
PI_OUT = "/data/home/census/v2pi-out"
# Collect-all mode (src/collect.rs, TSN_V2_COLLECT=1): v2 records every refusal at its recovery points
# (statement lists, imports) and keeps lowering, so one build lists all sites. The report is the whole stderr text:
#   error TSN2V2: N unsupported sites (collect mode)
#   <file>:<line>:<col>: v2: <reason>
#   ...
#   tally:
#        45  <reason>
# Without the mode (an older tsn) only the first refusal appears; both shapes are parsed.
PI_SCRIPT = r"""# one v2 build of pi's cli.ts (the machine is /data/home/pi-mono, $TSN is this worktree's binary)
O=%(out)s; rm -rf $O; mkdir -p $O
cp $TSN_HOME/%(tsconf)s tsconfig.tsn-cli.json || exit 90
TSN_V2=1 TSN_V2_COLLECT=1 TSN_OUT=$O/out.c timeout 1800 $TSN build tsconfig.tsn-cli.json > $O/build.log 2>&1; rc=$?
echo "__PI_RC__$rc"
sed -n 's/^error TSN2V2: \([0-9][0-9]*\) unsupported sites (collect mode)$/__PI_TOTAL__\1/p' $O/build.log
sed -n 's/^ *\([0-9][0-9]*\)  \(.*\)$/__PI_TALLY__\1\t\2/p' $O/build.log
sed -n 's/^error TSN2V2: \(.*\)$/__PI_ERR__\1/p' $O/build.log
sed -n 's/.*\(v2: .* not supported yet ([A-Za-z0-9_]*)\).*/__PI_SITE__\1/p' $O/build.log
echo "__PI_LOG__$(grep -c . $O/build.log)"
""" % dict(out=PI_OUT, tsconf=PI_TSCONFIG)


def pi_run():
    """v2 build of pi's cli.ts tsconfig on the census machine (through tools/remote-pi.sh, the v1 way: the pi-mono checkout
    with its node_modules, this worktree's tsn binary). Returns {rc, total, tally: {reason: n}, errs, lines, ok, note}.

    With TSN_V2_COLLECT=1 the build reports every site it can reach (a lower bound: a refused statement is one site even
    when it contains several unsupported constructs, and nothing after an unresolvable import is lowered). Without it, v2
    aborts at the first unsupported construct and `sites` holds that one first blocker."""
    p = subprocess.run(["bash", os.path.join(TSN, "tools/remote-pi.sh"), "-c", PI_SCRIPT],
                       cwd=TSN, capture_output=True, text=True, timeout=5400)
    text = (p.stdout or "") + (p.stderr or "")
    rc = re.search(r"__PI_RC__(\d+)", text)
    total = re.search(r"__PI_TOTAL__(\d+)", text)
    tally = {}
    for n, r in re.findall(r"__PI_TALLY__(\d+)\t(.*)", text):
        tally[r.strip()] = tally.get(r.strip(), 0) + int(n)
    errs = [m.strip() for m in re.findall(r"__PI_ERR__(.+)", text)]
    sites = {}
    for m in re.findall(r"__PI_SITE__(.+)", text):
        sites[m.strip()] = sites.get(m.strip(), 0) + 1
    lines = re.search(r"__PI_LOG__(\d+)", text)
    ok = bool(rc) and rc.group(1) == "0"
    note = ""
    if not rc:                                   # no marker: the run itself failed (sync, machine, ...)
        note = "the pi run did not report (infrastructure): " + " / ".join(l for l in text.strip().split("\n")[-3:])
    # collect mode if it said so; else the first blocker only (no tally, one site)
    collect = bool(total)
    if not collect and sites:
        tally = dict(sites)
        total_n = sum(sites.values())
    else:
        total_n = int(total.group(1)) if total else 0
    return dict(rc=int(rc.group(1)) if rc else -1, total=total_n, tally=tally, errs=errs, ok=ok, note=note,
                collect=collect, lines=int(lines.group(1)) if lines else 0)


def pi_summary(pi):
    """One line for the report/history: what the v2 build of pi's cli.ts did."""
    if not pi: return "not run"
    if pi["rc"] < 0: return pi["note"] or "did not report"
    if pi["ok"]: return "gets through"
    if pi["tally"]:
        r = sorted(pi["tally"].items(), key=lambda kv: (-kv[1], kv[0]))
        head = "%d sites (lower bound): " % pi["total"] if pi["collect"] else "first blocker: "
        return head + "; ".join("%d × %s" % (n, k) for k, n in r[:3]) + (" …" if len(r) > 3 else "")
    if pi["errs"]: return pi["errs"][0].replace("error TSN2V2: ", "")
    return "build failed (exit %d)" % pi["rc"]


# ---------------------------------------------------------------- history table (kept across runs)
HIST_START = "<!-- history:start -->"
HIST_END = "<!-- history:end -->"
HIST_MAX = 40


def history_rows(path):
    """The data rows of the history table in an existing report (so a regeneration keeps the earlier runs)."""
    try: text = open(path).read()
    except OSError: return []
    a = text.find(HIST_START); b = text.find(HIST_END)
    if a < 0 or b < 0 or b < a: return []
    rows = [l for l in text[a:b].split("\n") if l.startswith("|")]
    return rows[2:]                       # drop the header and the |---| separator


def git_rev(rev, short=True):
    p = subprocess.run(["git", "-C", TSN, "rev-parse"] + (["--short"] if short else []) + [rev],
                       capture_output=True, text=True)
    return p.stdout.strip() if p.returncode == 0 else ""


def history_line(tot, pi, master):
    head = git_rev("HEAD")
    if subprocess.run(["git", "-C", TSN, "status", "--porcelain", "--untracked-files=no"],
                      capture_output=True, text=True).stdout.strip():
        head += "+"                       # uncommitted changes in the tree that was measured
    return ("| %s | `%s` | `%s` | %d | %d | %d | %d | %s |"
            % (time.strftime("%Y-%m-%d %H:%M", time.gmtime()), head or "?", master or "?",
               sum(tot.values()), tot["P"], tot["U"], tot["X"], pi_summary(pi)))


def write_report(a, records, expected, t0, machines, build_note, wall, pi=None):
    suites = a.suites
    tot, per = status_table(records, suites)
    missing = {}
    for s in suites:
        miss = set(expected[s]) - {n for (ss, n) in records if ss == s}
        if miss: missing[s] = sorted(miss)
    allc = sum(len(v) for v in expected.values())
    L = []
    def w(s=""): L.append(s)
    head = os.popen("git -C %s rev-parse --short HEAD 2>/dev/null" % shlex.quote(TSN)).read().strip()
    mb = subprocess.run(["git", "-C", TSN, "merge-base", "HEAD", "master"], capture_output=True, text=True).stdout.strip()[:9]
    w("# v2 corpus: tests/cases* through `TSN_V2=1 tsn build`")
    w()
    w("Generated by `tools/v2-corpus.sh` on %s (commit `%s`), %d machine(s), wall time %d s."
      % (time.strftime("%Y-%m-%d %H:%M"), head or "?", machines, wall))
    w("The counts below are what the run measured; re-run the tool after a merge to get the next data point. %s" % build_note)
    w()
    if not (a.sample >= 0 or a.pick):
        row = history_line(tot, pi, mb)
        rows = history_rows(a.report)
        if rows and rows[-1].split("|", 2)[2] == row.split("|", 2)[2]:
            rows[-1] = row            # same measurement twice (a re-run): keep one line, with the newer time
        else:
            rows.append(row)
        rows = rows[-HIST_MAX:]
        w("## History (one line per full run; `commit` is the worktree that was measured, `+` = uncommitted changes, `master`")
        w("its merge base with master). The sections below are only the newest run.")
        w()
        w(HIST_START)
        w("| time (UTC) | commit | master | programs | pass | unsupported | crash | pi (`cli.ts`) |")
        w("|---|---|---|---|---|---|---|---|")
        for r in rows: w(r)
        w(HIST_END)
        w()
    w("## Scope and method")
    w()
    w("Every program of `tests/cases*` is compiled with `TSN_V2=1 tsn build tsconfig.json`, the generated C is compiled with")
    w("`gcc -O2 -fno-strict-aliasing -w -ffp-contract=off -I rt out.c -lm` and run. The reference output is produced exactly as")
    w("the v1 gate produces it (`tests/run*.sh`): Node 24 `--experimental-strip-types` with the case's own `// tsn-env:` /")
    w("`// tsn-node-flags:` / `// tsn-config:` settings, or the case's `.expect` / `expected.txt` / `expect.txt` file; the case")
    w("passes only when stdout is byte-identical and the exit status is what its v1 suite requires.")
    w()
    w("| suite | programs | pass | unsupported | C compile failed | output differs | crash | timeout | front-end refused | build failed | rejected ok / other / not | not counted |")
    w("|---|---|---|---|---|---|---|---|---|---|---|---|")
    def row(label, c):
        return ("| %s | %d | %d | %d | %d | %d | %d | %d | %d | %d | %d / %d / %d | %d |"
                % (label, sum(c.values()), c["P"], c["U"], c["C"], c["D"], c["X"], c["T"], c["F"], c["B"], c["R"], c["V"], c["N"],
                   c["K"]))
    for s in suites: w(row(s, per[s]))
    w(row("**total**", tot))
    w()
    w("`unsupported` = v2 refused explicitly (`v2: X not supported yet`, X clustered below; a bare `error TSN2V2:` message counts")
    w("too); `front-end refused` = the shared tsrs type checker / program loader refused the program, which v1 refuses the same")
    w("way (not a v2 gap); `crash` = the program exited non-zero or died on a signal where its v1 suite expects success;")
    w("`not counted` = skipped, or a v1-only semantic (`// tsn-expect-stop:` cases and network programs that compile — notes below).")
    w()
    # ---- pi: a real program, built the way tools/pi/cli-build.sh builds it with v1
    w("## pi: `packages/coding-agent/src/cli.ts` (`%s`)" % PI_TSCONFIG)
    w()
    if pi is None:
        w("Not run in this invocation (`--no-pi`, or a sampled run).")
    elif pi["rc"] < 0:
        w("The pi run failed before/around the build: %s" % pi["note"])
    else:
        w("`TSN_V2=1 tsn build tsconfig.tsn-cli.json` in the pi-mono checkout (packages, `node_modules`), the same entry")
        w("`tools/pi/cli-build.sh` gives v1, through `tools/remote-pi.sh` (same machine, same tree).")
        w()
        if pi["ok"]:
            w("**Gets through** — v2 lowered the whole program (exit 0); the C build / run is not part of this data point.")
        else:
            if pi["collect"]:
                w("**Does not get through** (tsn exit %d): %d unsupported sites (collect mode, `TSN_V2_COLLECT=1`)."
                  % (pi["rc"], pi["total"]))
                w()
                w("A **lower bound** on the program's unsupported sites: a refused statement counts once however many")
                w("unsupported constructs it contains, and nothing behind an unresolvable import is lowered (an import v2")
                w("cannot resolve is itself one site).")
            else:
                w("**Does not get through** (tsn exit %d). This tsn has no collect-all report (`TSN_V2_COLLECT=1`), so the")
                w("build stopped at the first unsupported construct: the first blocker only, not a census of the program.")
                w("A full census is in the history-table row of the run that had the collect-all mode (the tool switches")
                w("to the tally by itself once the tsn that runs has it).")
            w()
            if pi["tally"]:
                w("Sites by reason, most first:")
                w()
                w("| reason | sites |")
                w("|---|---|")
                for k, v in sorted(pi["tally"].items(), key=lambda kv: (-kv[1], kv[0])):
                    w("| `%s` | %d |" % (k, v))
            else:
                for e in pi["errs"][:10]: w("- `%s`" % e)
                if not pi["errs"]: w("- build failed with exit %d, no v2 refusal line in the log" % pi["rc"])
    w()
    w()
    if missing:
        w("**Missing results** (a shard did not report these; the tool failed):")
        for s, names in missing.items(): w("- %s: %d (%s)" % (s, len(names), ", ".join(names[:10]) + (" ..." if len(names) > 10 else "")))
        w()
    # ---- unsupported by reason
    cl = cluster(records, ("U",))
    w("## `v2: X not supported yet` by reason (%d programs, %d reasons)" % (tot["U"], len(cl)))
    w()
    w("Sorted by program count. The three shortest examples of each reason (source bytes) are what a lane needs to reproduce it.")
    w()
    for reason, items in sorted(cl.items(), key=lambda kv: (-len(kv[1]), kv[0])):
        w("### %s — %d programs" % (reason, len(items)))
        ex = examples(items)
        w("Shortest: " + ", ".join("`%s`" % fmt_item(i, True) for i in ex))
        w()
        w(_all_line(items))
        w()
    # ---- C compile failures
    for status, title in (("C", "C compile failures"), ("B", "tsn build failures (v2 crashed or failed to write the C)"),
                          ("F", "Refused by the shared front end (v1 refuses these too)"),
                          ("X", "Crashes"), ("D", "Output differs"), ("T", "Timeouts"), ("V", "Rejected for another reason"),
                          ("N", "Not rejected (a program the case requires tsn to refuse)")):
        cc = cluster(records, (status,))
        if not cc: continue
        n = sum(len(v) for v in cc.values())
        w("## %s (%d programs)" % (title, n))
        w()
        if status in ("C", "B", "X", "F"):
            w("Grouped by the message. Three shortest examples per group.")
            w()
            for msg, items in sorted(cc.items(), key=lambda kv: (-len(kv[1]), kv[0])):
                w("### %s — %d programs" % ((msg[:180] + " ...") if len(msg) > 180 else (msg or "(no message)"), len(items)))
                w("Shortest: " + ", ".join("`%s`" % fmt_item(i, True) for i in examples(items)))
                w()
                w(_all_line(items))
                w()
        else:
            for msg, items in sorted(cc.items(), key=lambda kv: (-len(kv[1]), kv[0])):
                if len(items) == 1:
                    w("- `%s`: %s" % (fmt_item(items[0]), msg[:300]))
                elif status == "N":
                    w("- %s: %d programs" % (msg[:200] or "(no message)", len(items)))
                    w("  " + _all_line(items, 40))
                else:
                    w("- %s: %d programs (%s): %s" % (msg[:200], len(items), ", ".join(fmt_item(i) for i in examples(items, 5)), ""))
            w()
    if tot["P"]:
        w("## Programs that pass (%d)" % tot["P"])
        w()
        w(", ".join(fmt_item(x) for x in sorted(records, key=lambda x: (x[0], x[1])) if records[x][0] == "P"))
        w()
    if tot["K"]:
        w("## Not counted (%d)" % tot["K"])
        w()
        kk = cluster(records, ("K",))
        for msg, items in sorted(kk.items(), key=lambda kv: (-len(kv[1]), kv[0])):
            w("- %s: %d programs (%s)" % (msg[:200], len(items), ", ".join(fmt_item(i) for i in examples(items, 5))))
        w()
    w("## Notes")
    w()
    w("- Not in this corpus: `tests/cases-gc` (the GC-linked runtime build, `tools/cc-gc.sh`; v2's runtime is malloc-based for now,")
    w("  docs/design-v2-ir.md §8.4) and `tests/cases-same` (compares two v1 builds under `TSN_NO_INTS` / `--units`, switches v2 has")
    w("  no equivalent of yet). Both stay covered by the v1 gate.")
    w("- `tests/cases-reject` programs are counted as `rejected as expected` only when tsn refuses with the message the case names;")
    w("  a refusal with another message is `rejected, other message`. A program v2 compiles is run and compared with Node like any")
    w("  other case (many v1 refusals only cover what v1 could not express): same stdout and zero / non-zero exit = pass. Node")
    w("  runs a file without import / export with \"use strict\" prepended, as tsn compiles every file strict.")
    w("  A compiled program Node cannot load (a tsn-only module such as tsn:reflect) is not counted.")
    w("- `// tsn-expect-stop:` cases (9) are v1 semantics: v1 stops explicitly after the expected output; v2 has no runtime-unsupported")
    w("  mechanism yet, so they are listed as not counted rather than as a crash.")
    w("- Network cases (`tests/cases-net`) that v2 compiles are not run: they need the local HTTP/HTTPS server `tests/run-net.sh`")
    w("  starts. With no built-ins in v2 yet, all of them are refused at build time.")
    w("- The C compiler and Node are the remote machines' (gcc 14, Node %s), as for the v1 gate." % rg.NODE_VER)
    w()
    text = "\n".join(L) + "\n"
    os.makedirs(os.path.dirname(os.path.abspath(a.report)) or ".", exist_ok=True)
    open(a.report, "w").write(text)
    if a.tsv:
        os.makedirs(os.path.dirname(os.path.abspath(a.tsv)) or ".", exist_ok=True)
        with open(a.tsv, "w") as f:
            f.write("# suite\tname\tstatus\tdetail\n")
            for (suite, name), (st, detail) in sorted(records.items()):
                f.write("%s\t%s\t%s\t%s\n" % (suite, name, st, detail))
    return L


def main():
    import signal
    def _term(*_): raise KeyboardInterrupt()
    for sg in (signal.SIGTERM, signal.SIGHUP): signal.signal(sg, _term)
    ap = argparse.ArgumentParser(add_help=False)
    ap.add_argument("--build", action="store_true", default=True)
    ap.add_argument("--no-build", action="store_true")
    ap.add_argument("--clean", action="store_true")
    ap.add_argument("--machines", type=int, default=int(os.environ.get("TSN_V2C_MACHINES", "0")))
    ap.add_argument("--shards", type=int, default=0)
    ap.add_argument("--jobs", type=int, default=int(os.environ.get("TSN_V2C_JOBS", str(JOBS))))
    ap.add_argument("--sample", type=int, default=-1)        # quick: TSN_SAMPLE percent by name hash + TSN_PICK
    ap.add_argument("--pick", default="")
    ap.add_argument("--suites", default="")
    ap.add_argument("--report", default="docs/v2-corpus.md")
    ap.add_argument("--tsv", default="")
    ap.add_argument("--timeout", type=int, default=3600)
    ap.add_argument("--pinned", action="store_true")
    ap.add_argument("--no-suspend", action="store_true")
    ap.add_argument("--fetch", action="store_true")          # also download the built binary into the worktree
    ap.add_argument("--no-pi", action="store_true")          # skip the pi data point (a full run does it by default)
    ap.add_argument("-h", "--help", action="store_true")
    a = ap.parse_args()
    if a.help:
        print(open(os.path.join(TSN, "tools/v2-corpus.sh")).read().split("set -eu")[0]); return 0
    a.suites = a.suites.split(",") if a.suites else list(SUITES)
    for s in a.suites:
        if s not in SUITES: sys.exit("unknown suite %s (known: %s)" % (s, " ".join(SUITES)))
    a.machines = max(0, min(a.machines, MAX_MACHINES))
    if a.no_build: a.build = False
    sampled = a.sample >= 0 or bool(a.pick)
    expected = {s: ([] if sampled else cases_of(s)) for s in a.suites}
    log("corpus: " + ", ".join("%s %d" % (s, len(expected[s])) for s in a.suites) + " = %d programs" % sum(len(v) for v in expected.values()))
    t0 = time.time()
    g = Corpus(a); g.t0 = t0
    cleanups.append(g.cleanup)
    cl = g.cl
    ms = [m for m in cl.machines() if not remote_build.excluded(m)]
    if not any((m.get("name") or "").startswith(remote_build.POOL_PREFIX) for m in ms):
        sys.exit("no remote pool machines available")
    cands, pooled = rg.pick_machines(cl, ms, a.machines or 8)
    if not a.machines:
        a.machines = min(8, len(cands)) if not a.pinned else min(16, len(cands))
    if a.pinned:   # shard k always on pool machine k (by name): comparable timings
        num = lambda m: int(re.sub(r"\D", "", m.get("name") or "") or 0)
        cands = sorted([m for m in ms if (m.get("name") or "").startswith(remote_build.POOL_PREFIX) and remote_build.in_cap(m)], key=num)[:a.machines]
        a.machines = len(cands)
    gms = cands[:a.machines]
    g.nshards = a.shards or len(gms)
    g.active = {m["id"] for m in gms}
    if not gms: log("no machines available"); return 2
    log("corpus machines: " + ", ".join("%s=%s" % (m.get("name"), m["id"]) for m in gms))
    log("%d shard(s) of %d process(es)" % (g.nshards, a.jobs))
    types, _ = rg.caches_local(False)
    g.types, g.types_path = types, rg.types_dir_remote(types) + "/node_modules/@types/node"
    files = corpus_files()
    log("test tree: %d files" % len(files))
    build_fail = None
    # ---- build (and push the binary to the other machines) + prepare the machines, concurrently
    build = None; fb = None
    if a.build:
        build = remote_build.Build(cl, TSN, ["tsn"], clean=a.clean, ms=ms)
        push = []
        for m in gms:
            if m["id"] == build.mid: continue
            push.append(("tsn", cl.upload_url(m["id"], "%s/tsn-%s.gz" % (BINDIR, g.tag)), m["id"]))
        def do_build():
            log("remote build of tsn on %s ..." % build.m.get("name", build.mid))
            return build.run(push=push, force=True)
        fb = cf.ThreadPoolExecutor(max_workers=1).submit(do_build)
    else:
        # --no-build: the local binary goes to every machine (gzipped, one upload per machine)
        import gzip
        # (TSN_V2_CORPUS_BIN: another binary, e.g. a snapshot while the worktree rebuilds)
        raw = open(os.environ.get("TSN_V2_CORPUS_BIN") or os.path.join(TSN, "target/release/tsn"), "rb").read()
        want_sha = hashlib.sha256(raw).hexdigest()
        data = gzip.compress(raw, 1)
        # TSN_V2_CORPUS_TEST_STALE=<machine name> | first: that machine gets another binary (the check below must refuse it)
        stale = os.environ.get("TSN_V2_CORPUS_TEST_STALE")
        for m in gms:
            cl.put(m["id"], "%s/tsn-%s.gz" % (BINDIR, g.tag), gzip.compress(b"#!/bin/sh\nexit 1\n", 1) if stale and stale in (m.get("name"), "first" if m is gms[0] else "") else data)
        log("pushed the local tsn (%d KB gz) to %d machines" % (len(data) // 1024, len(gms)))
    def bin_src_for(m):
        # the binary a shard runs must be this run's: its sha256 is checked on the machine, else the setup fails and the shard
        # goes to another machine. (12-10: one machine's push failed silently and it ran the worktree's previous binary from
        # its last corpus run, then BINDIR/tsn.gz, or a killed run's detached remote build pushed its older binary over the
        # new one: 94 programs compiled with an old tsn against the current runtime.) The pushed file is this run's own too.
        # (the message says what was there: its sha256 and the source file's size / time, for the next diagnosis)
        def check(src):
            if not want_sha: return "true"
            return ('{ H=$(sha256sum %s/w/target/release/tsn | cut -c1-64); [ "$H" = %s ] || { echo "__STALE_BIN__ %s got $H want %s from %s: '
                    '$(ls -l --time-style=+%%H:%%M:%%S %s 2>&1 | cut -d" " -f5-)"; false; }; }'
                    % (FIXED, want_sha, m.get("name"), want_sha[:12], src, src))
        if build and m["id"] == build.mid:
            src = "%s/%s" % (build.rd, remote_build.remote_path("tsn", "target/release/tsn", build.profile))
            return ("mkdir -p %s/w/target/release && cp %s %s/w/target/release/tsn && chmod +x %s/w/target/release/tsn && %s;"
                    % (FIXED, src, FIXED, FIXED, check(src)))
        src = "%s/tsn-%s.gz" % (BINDIR, g.tag)
        return ("mkdir -p %s/w/target/release && gunzip -c %s > %s/w/target/release/tsn && chmod +x %s/w/target/release/tsn && %s;"
                % (FIXED, src, FIXED, FIXED, check(src)))
    ready = []
    ex = cf.ThreadPoolExecutor(max_workers=len(gms) + 2)
    g.pool = ex
    fp = [(m, ex.submit(g.prepare, m, files, types)) for m in gms]
    build_note = "Sampled run (TSN_SAMPLE/TSN_PICK): the counts are a sample of the corpus, not all of it." if sampled else ""
    if build:
        brc = fb.result()
        if brc:
            log("remote build FAILED: %s" % build_note); return 2
        if build.pushfail:
            # a machine the binary did not reach still has the previous one in BINDIR: it leaves this run (as in remote-gate.py)
            bad = getattr(build, "pushfail_machines", set())
            log("pushing the binary failed for %s; leaving out %s" % (", ".join(build.pushfail), ", ".join(m["name"] for m in gms if m["id"] in bad) or "?"))
            fp = [(m, f) for m, f in fp if m["id"] not in bad]
        # the sha256 every machine's binary must have: the artifact the build made (changed, or the same as the local copy)
        want_sha = dict(build.changed).get("tsn") or build.local_shas().get("tsn") or ""
        build_note = ("tsn built remotely in %s s." % build.secs) + (" " + build_note if build_note else "")
        if a.fetch:
            try: build.download()
            except Exception as e: log("downloading the binary failed: %s" % e)
    for m, f in fp:
        try:
            if not f.result(): continue
        except Exception as e:
            g.errors.append("prepare %s: %s" % (m.get("name"), e)); continue
        g.bin_src[m["id"]] = bin_src_for(m)
        ready.append(m)
    if not ready:
        log("no machine ready: %s" % g.errors); return 2
    try:
        for k in range(g.nshards): g.put(k)
        ts = [threading.Thread(target=g.work, args=(m,), daemon=True) for m in ready]
        for t in ts: t.start()
        for t in ts: t.join()
        if g.pending and not g.stop: g.errors.append("shards never ran: %s" % g.pending)
    except KeyboardInterrupt:
        g.stop = True; g.errors.append("interrupted")
    finally:
        with cf.ThreadPoolExecutor(len(ready)) as pool:
            list(pool.map(lambda m: g.release(m), ready))
    records = {}
    for k, got in g.results.items(): records.update(got)
    # ---- the pi data point: one more build of a real program, the way tools/pi/cli-build.sh does it for v1
    pi = None
    if not a.no_pi and not sampled:
        log("pi: v2 build of %s ..." % PI_TSCONFIG)
        pi = pi_run()
        log("pi: %s" % pi_summary(pi))
    wall = time.time() - t0
    tsv_missing = sum(1 for s in a.suites for n in expected[s] if (s, n) not in records)
    L = write_report(a, records, expected, t0, len(ready), build_note, wall, pi)
    # stdout: the summary block of the report + errors
    i = next((i for i, l in enumerate(L) if l.startswith("| suite |")), 0)
    print("\n".join(L[:2] + L[i:i + len(a.suites) + 2]))
    for e in g.errors: print("ERROR: " + e)
    bad = bool(g.errors) or tsv_missing > 0
    print("v2 corpus: %d programs, %d pass, %d unsupported, %d C compile failed, %d output differ, %d crash, %d timeout, "
          "%d front-end refused, %d build failed, %d rejected-as-expected"
          % (len(records), *[sum(1 for v in records.values() if v[0] == st) for st in "PUCDXT FBR".replace(" ", "")]))
    if pi is not None: print("pi (%s): %s" % (PI_TSCONFIG, pi_summary(pi)))
    print("report: %s%s   wall time: %ds   %s" % (a.report, (" and " + a.tsv) if a.tsv else "", wall, "FAILED" if bad else "OK"))
    return 1 if bad else 0


cleanups = []
if __name__ == "__main__":
    rc = 2
    try:
        rc = main()
    except KeyboardInterrupt:
        print("ERROR: interrupted")
    finally:
        for c in cleanups: c()
    sys.exit(rc)
