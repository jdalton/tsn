#!/bin/bash
# v2-trainbench.sh — the training workloads of bench/train (library programs OUTSIDE the library table: the training set of the
# prebuilt PGO runtime, bench/train/README.md) built by v2, checked against Node and timed against Node and Bun.
#   tools/v2-trainbench.sh [names...]     e.g. tools/v2-trainbench.sh acorn qs      (all of bench/train/*/bench.ts without names)
#   RUNS=3: best of RUNS wall-clock times; LIMIT=60: seconds one run may take; BIN=<tsn>: the compiler (default target/release/tsn)
#   DIR=<dir>: another directory of <name>/bench.ts (e.g. DIR=bench/train/_fail: the workloads v2 cannot build or run right yet)
#   USED=1: also list the node_modules files the programs read (`USED <path>` lines)
#   CHECK=1: a correctness pass (RUNS=1, no bench lock; any pool machine through TSN_BENCH_MACHINE); SHOW=<n> lines of a failure (8)
# Machine: TSN_BENCH_MACHINE (the timing machine; runs wait for the bench lock). Built like the x-* programs
# of tools/v2-libab.sh TRAINX=1 (TSN_NO_TYPECHECK=1, gcc -O2); Node and Bun run one `bun build` bundle of the same program, as
# tools/v2-libbench.sh does. A row says fail:<step> when v2 cannot build / compile / run it, DIFF when its output is not Node's.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
# no run with a package whose licence keeps it out of the repository (GPL / AGPL / LGPL / SSPL, UNLICENSED, none):
# bench/train/licenses.py, bench/train/LICENSES.md, bench/train/_license/README.md
python3 "$TSN/bench/train/licenses.py" --check || exit 1
SRC=${DIR:-$TSN/bench/train}; SRC=$(cd "$SRC" && pwd)
W=$(mktemp -d); trap 'rm -rf $W' EXIT
P=$W/pkg; T=$P/tsn; mkdir -p $T/target/release $T/tools $T/lib $P/w
cp "${BIN:-$TSN/target/release/tsn}" $T/target/release/tsn
cp -r "$TSN/rt" $T/rt; rm -rf $T/rt/tests; cp -r "$TSN/lib/." $T/lib/; cp "$TSN/tools/v2-libs.sh" $T/tools/
for l in icu net; do [ -f "$TSN/$l/target/release/libtsn_$l.a" ] && { mkdir -p $T/$l/target/release; cp "$TSN/$l/target/release/libtsn_$l.a" $T/$l/target/release/; }; done
cp -r "$TSN/bench/train/node_modules" $P/node_modules
[ $# -gt 0 ] || set -- $(cd "$SRC" && ls */bench.ts | grep -v '^_' | cut -d/ -f1)
: > $P/list
for n in "$@"; do [ -f "$SRC/$n/bench.ts" ] || { echo "no $SRC/$n/bench.ts"; exit 1; }
  g=$P/w/x-$n/p; mkdir -p $g; cp "$SRC/$n"/*.ts $g/; ln -s ../../../node_modules $g/node_modules
  if [ -f "$SRC/$n/tsconfig.json" ]; then cp "$SRC/$n/tsconfig.json" $g/; else cp "$TSN/bench/train/tsconfig.json" $g/; fi
  echo "x-$n p tsconfig.json bench.ts" >> $P/list; done
cat > $P/build.sh <<'SH'
# build.sh <id> <dir> <tsconfig> <entry>
R=$PWD; T=$R/tsn; D=$R/w/$1; O=$D/o; mkdir -p $O; cd $D/$2
bun build $4 --target=node --format=esm --metafile=$O/meta.json --outfile $O/bundle.mjs > $O/bun.log 2>&1 || { echo bundle; cat $O/bun.log; } > $O/fail.node
if ! TSN_NO_TYPECHECK=1 TSN_V2=1 TSN_LIB=$T/lib TSN_DEPFILE=$O/deps TSN_OUT=$O/v2.c timeout 600 $T/target/release/tsn build $3 > $O/v2.log 2>&1; then { echo build; grep -v '^$' $O/v2.log; } > $O/fail.v2
elif ! timeout 900 gcc -O2 -w -I $T/rt -o $O/v2 $O/v2.c $(bash $T/tools/v2-libs.sh $O/v2.c) -lm > $O/v2cc.log 2>&1; then { echo cc; grep -m5 error $O/v2cc.log; } > $O/fail.v2; fi
exit 0
SH
cat > $P/run.sh <<'SH'
export PATH=/data/home/.local/bin:/data/home/.bun/bin:$PATH
NODE=node; [ -x /data/home/node24/bin/node ] && NODE=/data/home/node24/bin/node
xargs -P 6 -L 1 bash build.sh < list
best() { # best <out> <command...>: milliseconds, or the exit status as "rc<n>"
  local o=$1 b="" r; shift
  for r in $(seq $RUNS); do
    local s=$(date +%s%N); timeout $LIMIT "$@" > $o 2>$o.err; local rc=$?; local e=$(date +%s%N)
    [ $rc = 0 ] || { echo rc$rc; return; }
    local t=$(( (e - s) / 1000000 )); if [ -z "$b" ] || [ $t -lt $b ]; then b=$t; fi
  done
  echo $b
}
echo "bun $(bun --version)  node $($NODE --version)"
printf "%-22s %8s %8s %8s %8s %8s %10s\n" program v2 node bun v2/node v2/bun v2.text
rat() { awk -v a=$1 -v b=$2 'BEGIN { if (a ~ /^[0-9]+$/ && b ~ /^[0-9]+$/ && b > 0) printf "%.2f", a / b; else print "-" }'; }
: > rows
while read id dir conf entry; do
  O=$PWD/w/$id/o; cd w/$id/$dir
  tn=$(best $O/node.out $NODE $O/bundle.mjs); tb=$(best $O/bun.out bun run $O/bundle.mjs); t2=-; x=-
  case $tn in rc*) [ -f $O/fail.node ] || { echo "node $tn"; tail -$((SHOW + 5)) $O/node.out.err; } > $O/fail.node;; esac
  if [ -f $O/fail.v2 ]; then t2=fail:$(head -1 $O/fail.v2)
  else
    x=$(size -A $O/v2 | awk '$1 == ".text" { print $2 }')
    t2=$(best $O/v2.out $O/v2)
    case $t2 in rc*) { echo "run $t2"; grep -m3 -E '^[A-Za-z]*Error|^v2:|^tsn|rror:' $O/v2.out.err; head -3 $O/v2.out.err; echo ...; tail -3 $O/v2.out.err; } > $O/fail.v2; t2=fail:run;; *) cmp -s $O/v2.out $O/node.out || { { echo "output differs (v2 < > node)"; diff $O/v2.out $O/node.out | head -$SHOW; } > $O/fail.v2; t2=DIFF; };; esac
  fi
  case $tb in rc*) ;; *) cmp -s $O/bun.out $O/node.out || tb=DIFF;; esac
  cd $OLDPWD
  b=$(rat $t2 $tn); c=$(rat $t2 $tb); printf "%-22s %8s %8s %8s %8s %8s %10s\n" ${id#x-} $t2 $tn $tb $b $c $x
  echo "$b $c" >> rows
done < list
awk '{ if ($1 != "-") { b += log($1 + 1e-9); m++; if ($1 > 1) s++ } if ($2 != "-") { c += log($2 + 1e-9); k++; if ($2 > 1) u++ } } END { printf "%d programs: %d same as Node; geomean v2/node %.2f (%d slower than Node), v2/bun %.2f (%d slower than Bun)\n", NR, m, m ? exp(b / m) : 0, s, k ? exp(c / k) : 0, u }' rows
# a program that loads a library of the library table, directly or through a dependency (the files tsn read, the inputs of the
# bundle and the paths named in the C): `overlap <name> <libraries>`; it belongs in bench/train/_overlap, not in the training set
while read id rest; do o=$(cat w/$id/o/deps w/$id/o/meta.json w/$id/o/v2.c 2>/dev/null | grep -oE 'node_modules/(@[A-Za-z0-9_.-]+/)?[A-Za-z0-9_.-]+' | sed 's,^node_modules/,,' | sort -u | grep -Fx -e colord -e date-fns -e destr -e entities -e fflate -e fuse.js -e highlight.js -e htmlparser2 -e jsonc-parser -e lru-cache -e marked -e minimatch -e minisearch -e mitt -e ms -e @noble/curves -e @noble/hashes -e p-queue -e partial-json -e path-to-regexp -e scule -e smol-toml -e superstruct -e ufo -e ulid -e uuid -e valibot -e yaml | tr '\n' ' ')
  [ -n "$o" ] && echo "overlap ${id#x-} $o"; done < list
# USED=1: the node_modules files the programs read: the modules of tsn's build (TSN_DEPFILE), the inputs of the bundle
# (bun's metafile) and the paths named in the C, as `USED <path>` lines (bench/train/add.sh --prune)
[ -n "$USED" ] && { cat w/*/o/deps w/*/o/meta.json w/*/o/v2.c 2>/dev/null | grep -oE 'node_modules/[A-Za-z0-9@_./+-]+[.](js|mjs|cjs|json)' | sort -u | sed 's/^/USED /'; }
while read id rest; do for f in w/$id/o/fail.node w/$id/o/fail.v2; do [ -f $f ] && { echo "== ${id#x-} $(basename $f)"; head -$((SHOW + 2)) $f | cut -c1-300; }; done; done < list
exit 0
SH
D=tb-$$; IBX="python3 $TSN/tools/ibx.py"; M=${TSN_BENCH_MACHINE:-$($IBX default-machine bench)}; A=/data/home/.tsn-active/$D
LOCK="flock /tmp/tsn-bench.lock"; RUNS=${RUNS:-3}; [ -n "${CHECK:-}" ] && { LOCK=; RUNS=1; }
tar czf $W/$D.tgz -C $P .
$IBX wake $M > /dev/null 2>&1 || true
$IBX put $M $W/$D.tgz /data/home/$D.tgz
set +e
$IBX run $M /data/home/$D.run "mkdir -p /data/home/.tsn-active; touch $A; trap 'rm -f $A' EXIT; mkdir -p /data/home/$D && cd /data/home/$D && tar xzf ../$D.tgz && RUNS=$RUNS LIMIT=${LIMIT:-60} SHOW=${SHOW:-8} USED=${USED:-} $LOCK bash run.sh 2>&1; cd / && rm -rf /data/home/$D /data/home/$D.tgz" ${TSN_RR_TIMEOUT:-5400}
rc=$?
[ $rc = 0 ] || $IBX exec $M "rm -rf $A /data/home/$D /data/home/$D.tgz" 60
$IBX idle-suspend $M
