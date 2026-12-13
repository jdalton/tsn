#!/bin/bash
# v2-assume.sh — the ceiling of TSN_V2_OPT=assume (src/assume.rs, docs/REPORT-v2assume.md) on the library workloads.
#   tools/v2-assume.sh <out dir> [names...]          (without names: every library but the -hinted / -perf / -ago variants)
# Per library, on the bench machine (TSN_BENCH_MACHINE, default the libbench one; under the bench lock):
#   1. count build (TSN_V2_OPT=assume=count, -O1 -no-pie), run once: the dump (<out>/<lib>.dump) → the table (tools/v2-assume.py)
#   2. base build (as master) and one build per variant, all -O2; VARIANTS="A=assume F=assume,-inline P=assume/prim,int" (name=TSN_V2_OPT[/TSN_V2_ASSUME_KINDS][@TSN_V2_ASSUME_INLX][%TSN_V2_TYPES[:TSN_V2_TYPES_KINDS]][+ENV=VALUE...])
#   3. RUNS=3 rounds, in turns: base, the variants, node, bun; best of each. Outputs compared with Node's.
#   CNT=1: base and each variant built once more with TSN_V2_GUARD_COUNT=1 (variants also TSN_V2_ASSUME_CNT=1) and run:
#   the guards and checks that ran (<lib>.<v>.chk; column chk:<name>)
# (every run has TSN_V2_ASM_OUT in its environment, as the count run: process.env's keys are an input — fuse.js reads them)
# <out>/table.txt: ms, ratios to base, .text bytes; <out>/<lib>.{dump,table,stats,err.<v>}.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
OUT=$1; shift; mkdir -p $OUT; W=$(mktemp -d); trap 'rm -rf $W' EXIT
if [ $# -eq 0 ]; then set -- $(python3 -c 'import json, sys; print(*[l["name"] for l in json.load(open(sys.argv[1])) if not l["name"].endswith(("-hinted", "-perf", "-ago"))])' "$TSN/bench/compare/libs/libs.json"); fi
python3 "$TSN/bench/compare/prepare.py" $W/pkg --groups lib --libs "$(IFS=,; echo "$*")" > $W/prep.log 2>&1 || { tail -5 $W/prep.log; exit 1; }
P=$W/pkg
cp "$TSN/tools/v2-libs.sh" "$TSN/tools/v2-assume.py" "$TSN/tools/v2-gap-fold.py" $P/tsn/tools/
python3 - $P <<'PY'
import json, sys
p = sys.argv[1]
with open(p + "/list", "w") as f:
    for w in json.load(open(p + "/manifest.json"))["workloads"]:
        f.write("%s %s %s %s\n" % (w["id"], w["tsn_proj"], w["tsn_tsconfig"], w["bundle_src"]))
PY
echo "${VARIANTS:-A=assume}" > $P/variants
cat > $P/build.sh <<'SH'
# build.sh <id> <dir> <tsconfig> <entry>
R=$PWD; T=$R/tsn; D=$R/w/$1; O=$D/o; mkdir -p $O; cd $D/$2
# cmp-bench.notypecheck (prepare.py, libs.json "no_typecheck"): a library written for an older TypeScript, whose unchanged source
# today's checker reports errors in; built without the type check (v2 takes no type facts from the files that have errors)
if [ -f cmp-bench.notypecheck ]; then export TSN_NO_TYPECHECK=1; fi
export INIT CNT INIT_OPT
tsn() { TSN_V2=1 TSN_OUT=$1 timeout 900 $T/target/release/tsn build $CONF > $1.log 2>&1 || { echo "build $1: $(grep -v '^$' $1.log | head -3)" >> $O/fail; return 1; }; }
cc() { timeout 900 gcc $3 -w -I $T/rt -o $2 $1 $(bash $T/tools/v2-libs.sh $1) -lm > $2.cc.log 2>&1 || { echo "cc $2: $(grep error $2.cc.log | head -3)" >> $O/fail; return 1; }; }
CONF=$3
bun build $4 --target=node --format=esm --outfile $O/bundle.mjs > $O/bun.log 2>&1 || echo "bun bundle failed" >> $O/fail
# INIT=1: the module-init census (rt/tsn2_acccnt.h TSN2_ACCINIT) only (INIT_OPT: its TSN_V2_OPT)
if [ -n "$INIT" ]; then
  WR="-Wl,--wrap=clock_gettime,--wrap=gettimeofday,--wrap=time,--wrap=getenv,--wrap=open,--wrap=openat,--wrap=fopen,--wrap=getrandom"
  (export TSN_V2_ACC_COUNT=1 TSN_V2_ACC_INIT=1 TSN_V2_OPT=$INIT_OPT; tsn $O/ain.c) && cc $O/ain.c $O/ain "-O1 $WR" && { TSN_V2_ACC_OUT=$O/ain.dump timeout 900 $O/ain > $O/ain.out 2> $O/ain.err || echo "init census run rc $?" >> $O/fail; }
  exit 0
fi
# 1. the count build and its run
(export TSN_V2_OPT=assume=count TSN_V2_ASSUME_LOCS=$O/locs; tsn $O/cnt.c) && cc $O/cnt.c $O/cnt "-O1 -no-pie" && { TSN_V2_ASM_OUT=$O/dump timeout 900 $O/cnt > $O/cnt.out 2> $O/cnt.err || echo "count run rc $?" >> $O/fail; nm $O/cnt > $O/nm; }
[ -s $O/dump ] && { python3 $T/tools/v2-assume.py table $O/dump $O/nm > $O/table; python3 $T/tools/v2-assume.py stats $O/dump $O/nm > $O/stats; }
# 2. base and the variants
{ (export TSN_V2_CONTRACT_WHY=$O/why; tsn $O/base.c) && cc $O/base.c $O/base -O2; [ -n "$PERF" ] && cc $O/base.c $O/base-p "-O2 -g -fno-omit-frame-pointer"; } &
[ -n "$CNT" ] && { (export TSN_V2_GUARD_COUNT=1; tsn $O/base-cnt.c) && cc $O/base-cnt.c $O/base-cnt -O2; } &
for v in $(cat $R/variants); do n=${v%%=*}; r=${v#*=}; ev=""; case $r in *+*) ev=${r#*+}; r=${r%%+*};; esac; ty=""; case $r in *%*) ty=${r#*%}; r=${r%%\%*};; esac; tk=""; case $ty in *:*) tk=${ty#*:}; ty=${ty%%:*};; esac
  x=1; case $r in *@*) x=${r#*@}; r=${r%@*};; esac; opt=${r%%/*}; k=""; [ "$r" != "$opt" ] && k=${r#*/}
  ( export TSN_V2_OPT=$opt TSN_V2_ASSUME=$O/table TSN_V2_ASSUME_KINDS=$k TSN_V2_ASSUME_INLX=$x TSN_V2_TYPES=$ty TSN_V2_TYPES_KINDS=$tk; [ -z "$ty" ] && unset TSN_V2_TYPES; [ -n "$ev" ] && export $(echo $ev | tr + ' '); tsn $O/$n.c && cc $O/$n.c $O/$n -O2; [ -n "$PERF" ] && cc $O/$n.c $O/$n-p "-O2 -g -fno-omit-frame-pointer"
    if [ -n "$CNT" ]; then export TSN_V2_ASSUME_CNT=1 TSN_V2_GUARD_COUNT=1; tsn $O/$n-cnt.c && cc $O/$n-cnt.c $O/$n-cnt -O2; fi ) &
done; wait
exit 0
SH
cat > $P/run.sh <<'SH'
export PATH=/data/home/.local/bin:/data/home/.bun/bin:$PATH
NODE=node; [ -x /data/home/node24/bin/node ] && NODE=/data/home/node24/bin/node
xargs -P 4 -L 1 bash build.sh < list
if [ -n "$INIT" ]; then mkdir -p res; while read id rest; do cp w/$id/o/ain.dump res/${id#lib-}.ain 2>/dev/null; cp w/$id/o/fail res/${id#lib-}.fail 2>/dev/null; R=$PWD; (cd w/$id/$(echo $rest | cut -d" " -f1) && $NODE $R/w/$id/o/bundle.mjs > $R/w/$id/o/node.out 2>/dev/null); cmp -s w/$id/o/ain.out w/$id/o/node.out || echo "${id#lib-}: init census output differs from node" >> res/notes; done < list; tar czf ../$1-res.tgz -C res .; exit 0; fi
V=$(for v in $(cat variants); do echo ${v%%=*}; done)
echo "bun $(bun --version)  node $($NODE --version)  variants: $(cat variants)"
{ printf "%-16s %8s" lib base; for n in $V; do printf " %8s %7s" $n $n/b; done; printf " %8s %8s %9s" node bun base.text; for n in $V; do printf " %9s" $n.text; done; [ -n "$CNT" ] && for n in $V; do printf " %12s" chk:$n; done; echo; } > table.txt
while read id dir conf entry; do O=$PWD/w/$id/o; (cd w/$id/$dir
  for r in $(seq $RUNS); do for k in base $V node bun; do
    case $k in node) c="$NODE $O/bundle.mjs";; bun) c="bun run $O/bundle.mjs";; *) [ -x $O/$k ] || continue; c=$O/$k;; esac
    s=$(date +%s%N); TSN_V2_ASM_OUT=/dev/null timeout 120 $c > $O/$k.out 2> $O/$k.err; rc=$?; t=$(( ($(date +%s%N) - s) / 1000 )); [ $rc = 0 ] && echo $t >> $O/$k.t || echo $rc >> $O/$k.bad; done; done
  if [ -n "$CNT" ]; then for n in base $V; do [ -x $O/$n-cnt ] && TSN_V2_ASM_OUT=$O/$n.chk TSN2_TYPES_OUT=$O/$n.types TSN_V2_ACC_OUT=$O/$n.acc timeout 300 $O/$n-cnt > /dev/null 2>&1; done; fi
  python3 - $O ${id#lib-} "$V" "$CNT" <<'PY'
import os, sys, subprocess
o, name, vs, cnt = sys.argv[1], sys.argv[2], sys.argv[3].split(), sys.argv[4]
def best(k):
    try: return min(int(x) for x in open("%s/%s.t" % (o, k)))
    except Exception: return None
def same(k):
    try: return open("%s/%s.out" % (o, k), "rb").read() == open(o + "/node.out", "rb").read() and not os.path.exists("%s/%s.bad" % (o, k))
    except Exception: return False
def text(k):
    try:
        for l in subprocess.run(["size", "-A", "%s/%s" % (o, k)], capture_output=True, text=True).stdout.splitlines():
            f = l.split()
            if f and f[0] == ".text": return f[1]
    except Exception: pass
    return "-"
b = best("base"); r = "%-16s %8s" % (name, "%.1f" % (b / 1000) if b else "-")
for k in vs:
    t = best(k)
    if t and b and same(k): r += " %8.1f %7.3f" % (t / 1000, t / b)
    elif os.path.exists("%s/%s.bad" % (o, k)): r += " %8s %7s" % ("FAIL", "-")
    elif t: r += " %8s %7s" % ("DIFF", "-")
    else: r += " %8s %7s" % ("-", "-")
for k in ("node", "bun"):
    t = best(k); r += " %8s" % ("%.1f" % (t / 1000) if t else "-")
r += " %9s" % text("base")
for k in vs: r += " %9s" % text(k)
if cnt:
    for k in vs:
        try: r += " %12s" % open("%s/%s.chk" % (o, k)).read().split()[1]
        except Exception: r += " %12s" % "-"
if not same("base"): r += "  (base differs from node)"
if not same("cnt"): r += "  (count build differs from node)"
print(r + ("  " + open(o + "/fail").read().replace("\n", "; ")[:200] if os.path.exists(o + "/fail") else ""))
PY
  ) >> table.txt; done < list
python3 - >> table.txt <<'PY'
import math
rows = [l.split() for l in open("table.txt")][1:]
hdr = open("table.txt").readline().split()
for i, h in enumerate(hdr):
    if h.endswith("/b"):
        v = [float(r[i]) for r in rows if len(r) > i and r[i].replace(".", "").isdigit()]
        if v: print("geomean %s %.3f (%d libs)" % (h, math.exp(sum(map(math.log, v)) / len(v)), len(v)))
def gm(col, ref):
    v = []
    for r in rows:
        try: v.append(float(r[hdr.index(col)]) / float(r[hdr.index(ref)]))
        except Exception: pass
    return (math.exp(sum(map(math.log, v)) / len(v)), len(v)) if v else (0, 0)
for c in ["base"] + [h[:-2] for h in hdr if h.endswith("/b")]:
    a, n = gm(c, "node"); b, m = gm(c, "bun")
    print("geomean %s/node %.3f (%d)  %s/bun %.3f (%d)" % (c, a, n, c, b, m))
PY
# PERF=1: tools/v2-gap.sh's profiles (its perf, unpacked once into /data/home/v2gap-perf) of base and each variant (a -g copy)
# and of Node: res/gap-<build>/<lib>/{v2.folded,node.folded,v2.fnsym,times} for tools/v2-gap-class.py
if [ -n "$PERF" ]; then
  PD=/data/home/v2gap-perf; [ -x $PD/x/usr/bin/perf ] || echo "PERF: no perf in $PD (run tools/v2-gap.sh once)"
  PF="env LD_LIBRARY_PATH=$(cat $PD/ldpath 2>/dev/null) $PD/x/usr/bin/perf"; U=$(id -un)
  while read id dir rest; do O=$PWD/w/$id/o; L=${id#lib-}; R0=$PWD; cd w/$id/$dir
    sudo -n $PF record -q -e cpu-clock -F 4000 -g -o $O/node.data -- sudo -n -u $U $NODE --perf-basic-prof $O/bundle.mjs > /dev/null 2>&1
    sudo -n chown $U $O/node.data; $PF script -i $O/node.data -F comm,pid,tid,ip,sym,symoff,dso > $O/node.script 2>/dev/null
    python3 $R0/tsn/tools/v2-gap-fold.py $O/node.script - $O/node.folded; rm -f $O/node.data $O/node.script /tmp/perf-*.map
    for k in base $V; do [ -x $O/$k-p ] || continue; G=$R0/res/gap-$k/$L; mkdir -p $G
      sudo -n $PF record -q -e cpu-clock -F 4000 -g -o $O/$k.data -- sudo -n -u $U $O/$k-p > /dev/null 2>&1
      sudo -n chown $U $O/$k.data; $PF script -i $O/$k.data -F comm,pid,tid,ip,sym,symoff,dso > $O/$k.script 2>/dev/null
      python3 $R0/tsn/tools/v2-gap-fold.py $O/$k.script $O/$k-p $G/v2.folded; rm -f $O/$k.data $O/$k.script
      grep '^TSN2_FNSYM(' $O/$k.c > $G/v2.fnsym; cp $O/node.folded $G/
      { for t in $(cat $O/$k.t 2>/dev/null); do echo "v2 1 0 $t"; done; for t in $(cat $O/node.t 2>/dev/null); do echo "node 1 0 $t"; done; } > $G/times
      cmp -s $O/$k.out $O/node.out && echo same > $G/outcmp || echo DIFF > $G/outcmp; done
    cd $R0; done < list; fi
mkdir -p res; cp table.txt res/; while read id rest; do for x in dump table stats fail nm locs why; do cp w/$id/o/$x res/${id#lib-}.$x 2>/dev/null; done
  for x in w/$id/o/*.prof; do [ -f $x ] && cp $x res/${id#lib-}.$(basename $x); done; [ -n "$KEEPC" ] && for v in base $V; do gzip -c w/$id/o/$v.c > res/${id#lib-}.$v.c.gz 2>/dev/null; done
  for e in w/$id/o/*.err; do [ -s $e ] && tail -3 $e > res/${id#lib-}.$(basename $e) 2>/dev/null; done
  cp w/$id/o/base.chk res/${id#lib-}.base.chk 2>/dev/null
  for v in $V; do [ -f w/$id/o/$v.c ] && grep -o '/\*asm:[0-9]:[0-9]\*/' w/$id/o/$v.c | sort | uniq -c > res/${id#lib-}.$v.exits; cp w/$id/o/$v.chk res/${id#lib-}.$v.chk 2>/dev/null; cp w/$id/o/$v.types res/${id#lib-}.$v.types 2>/dev/null; gzip -c w/$id/o/$v.acc > res/${id#lib-}.$v.acc.gz 2>/dev/null; cp w/$id/o/$v.c.log res/${id#lib-}.$v.log 2>/dev/null; done
  for v in $V; do k=$(grep -o 'point [^ ]*' w/$id/o/$v.err 2>/dev/null | head -1 | cut -d' ' -f2); [ -n "$k" ] && { echo "== $k in table: $(grep -c "^$k	" w/$id/o/table) cnt.c: $(grep -c "\"$k\"" w/$id/o/cnt.c)"; grep -n -B60 -A5 "\"$k\"" w/$id/o/$v.c | head -120; echo "== cnt.c"; grep -n -B60 -A5 "\"$k\"" w/$id/o/cnt.c | head -150; } > res/${id#lib-}.$v.fail; done; done < list; tar czf ../$1-res.tgz -C res .
cat table.txt
SH
D=asm-$$; IBX="python3 $TSN/tools/ibx.py"; M=${TSN_BENCH_MACHINE:-$($IBX default-machine bench)}; A=/data/home/.tsn-active/$D
tar czf $W/$D.tgz -C $P .
$IBX put $M $W/$D.tgz /data/home/$D.tgz
set +e
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $A; trap 'rm -f $A' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && RUNS=${RUNS:-3} CNT=${CNT:-} INIT=${INIT:-} INIT_OPT=${INIT_OPT:-} PERF=${PERF:-} KEEPC=${KEEPC:-} flock /tmp/tsn-bench.lock bash run.sh $D 2>&1; cd / && rm -rf /data/home/$D /data/home/$D.tgz" ${TSN_RR_TIMEOUT:-7200}
rc=$?
$IBX get $M /data/home/$D-res.tgz $W/r.tgz && tar xzf $W/r.tgz -C $OUT; $IBX exec $M "rm -rf $A /data/home/$D-res.tgz" 60
exit $rc
