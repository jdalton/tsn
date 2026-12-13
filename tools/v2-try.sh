#!/bin/bash
# v2-try.sh — run the v2 pipeline on tests/v2/*.ts (or the files given) on a remote machine and compare with Node.
#   tools/v2-try.sh [tests/v2/x.ts ...]     TSN_BENCH_MACHINE picks the machine (tools/remote-run.sh); KEEP_C=1 prints the C on failure
#   TSN_V2_TYPES=... the type facts mode (src/types.rs)
#   TSN_V2_OPT=... picks the optimizations (src/predict.rs Opts); the C is compiled with -DTSN2_VERIFY (every prediction the
#   code relies on is checked at run time) unless V2_VERIFY=0
#   V2_ICU=1 always ships icu's static library (a subset of tests may need it without naming Intl); V2_TSN_BIN=<path> runs
#   another tsn binary than target/release/tsn
#   RTPGO=1 V2_VERIFY=0: every program compiled as `TSN_V2=1 tsn run` compiles it (tools/v2-rtpgo-cc.sh: the prebuilt runtime unit with
#   the shipped profile rt/prof)
#   Every program also runs under TSN2_GC_STRESS=$V2_STRESS (default 1: a collection at every allocation); V2_STRESS=0 skips that.
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
# Array element storage is private to rt/tsn2_arr.h (elements kinds): everything else uses tsn2_arr_get / tsn2_arr_put /
# tsn2_arr_els_v. The collector's visit of the buffer pointer is the one allowed direct access (comments do not count).
if bad=$(grep -n -- '->el\b' "$TSN"/rt/tsn2*.h | grep -v '^[^:]*/tsn2_arr\.h:' | grep -v '^[^:]*:[0-9]*: *//' | grep -v 'tsn2_visit_p((void \*\*)(void \*)&a->el)'); then
  echo "FAIL: direct ->el outside rt/tsn2_arr.h (use tsn2_arr_get / tsn2_arr_put / tsn2_arr_els_v):"; echo "$bad"; exit 1
fi
# every native lib declares must be defined in rt (else every program loading that module fails to compile in C)
missing=$(grep -rhoE 'declare function __tsn2_[A-Za-z0-9_]+' "$TSN/lib" | sed 's/declare function //' | sort -u | while read n; do grep -rqE " $n\(" "$TSN/rt" || echo "$n"; done)
if [ -n "$missing" ]; then echo "FAIL natives declared in lib without a definition in rt: $missing"; exit 1; fi
# file-scope functions and state in rt headers use TSN2_FN / TSN2_VAR (rt/tsn2_linkage.h: one runtime unit in
# multi-unit programs), never plain `static` (tools/v2-rt-linkage.py rewrites them; `static inline` / `static const` stay)
python3 "$TSN/tools/v2-rt-linkage.py" --check || exit 1
# V2_TRY_PREPARE=<empty dir>: only assemble the directory that goes to the machine there, do not run it (tools/v2-gate.sh)
if [ -n "${V2_TRY_PREPARE:-}" ]; then W=$V2_TRY_PREPARE; else W=$(mktemp -d); trap 'rm -rf $W' EXIT; fi
mkdir -p $W/rt $W/t
cp "${V2_TSN_BIN:-$TSN/target/release/tsn}" $W/tsn   # V2_TSN_BIN: another tsn binary (e.g. a snapshot while rebuilding)
cp -r "$TSN/rt/." $W/rt/
# link sets (tools/v2-libs.sh): icu/'s static library when a test may use Intl (it is large: only then)
mkdir -p $W/tools && cp "$TSN/tools/v2-libs.sh" $W/tools/
if [ -f "$TSN/icu/target/release/libtsn_icu.a" ] && { [ -n "${V2_ICU:-}" ] || grep -rlqE 'Intl\b|toLocale|localeCompare' "${@:-$TSN/tests/v2}" 2>/dev/null; }; then
  mkdir -p $W/icu/target/release && cp "$TSN/icu/target/release/libtsn_icu.a" $W/icu/target/release/
fi
# net/'s static library when a test may use node:tls / https / fetch / sqlite (link sets "net", "sqlite")
if [ -f "$TSN/net/target/release/libtsn_net.a" ] && grep -rlqE 'node:tls|"tls"|https|fetch|node:sqlite' "${@:-$TSN/tests/v2}" 2>/dev/null; then
  mkdir -p $W/net/target/release && cp "$TSN/net/target/release/libtsn_net.a" $W/net/target/release/
fi
mkdir -p $W/lib && cp -r "$TSN/lib/." $W/lib/   # the built-in modules (src/nodelib.rs), found through TSN_LIB
# @types/node for the tests of the built-in modules (same lookup as tests/run-node.sh); found by walking up from w/<test>/
for c in "${TSN_TYPES_NODE:-}" "$TSN/node_modules/@types/node" "$TSN/../tsnative/pi-mono/node_modules/@types/node"; do
  if [ -n "$c" ] && [ -d "$c" ]; then
    # (remote-run.sh does not upload node_modules: shipped as types/, linked into node_modules/ on the machine)
    mkdir -p $W/types && cp -rL "$c" $W/types/node
    [ -d "$c/../../undici-types" ] && cp -rL "$c/../../undici-types" $W/types/undici-types
    break
  fi
done
# tests/v2/todo/ holds tests waiting for another lane, tests/v2/bench/ is the benchmark set (tools/v2-bench.sh): not in the default set
if [ $# -eq 0 ]; then set -- "$TSN"/tests/v2/*.ts $(ls -d "$TSN"/tests/v2/*/ | grep -vE '/(bench|todo)/$'); fi
# a test is one file, or a directory of modules whose entry is main.ts
# (a directory test's node_modules/ — npm package tests — travels as node_modules.pkg/: remote-run.sh leaves node_modules out;
# so do the node_modules nested in it, a package's own copies of its dependencies: renamed back by tools/v2-try-run.sh / v2-samec.sh)
for f in "$@"; do
  case "$f" in */rt|*/rt/|*/todo|*/todo/) continue;; esac
  cp -r "${f%/}" $W/t/; find "$W/t/$(basename "${f%/}")" -depth -type d -name node_modules -execdir mv {} node_modules.pkg \;
done
# runtime tests: tests/v2/rt/*.c include the runtime directly; their output must equal the .expected file next to them
mkdir -p $W/rtt; cp "$TSN"/tests/v2/rt/*.c "$TSN"/tests/v2/rt/*.expected $W/rtt/ 2>/dev/null || true
cp "$TSN/tools/v2-try-run.sh" $W/run.sh   # the remote part (shared with tools/v2-gate.sh)
cp "$TSN/tools/v2-rt-obj.sh" "$TSN/tools/v2-rtpgo-cc.sh" $W/tools/; cp "$TSN/tools/v2-pty.py" $W/tools/   # the runtime's object, cached on the machine (run.sh links the programs against it)
# par.sh: run.sh as one process per core (each claims the next test, own emission cache — the mechanism tools/v2-gate.sh
# uses), then the failures once more alone (timer-order tests are sensitive to a busy machine); the retry's result counts
cat > $W/par.sh <<'SH'
if [ -d types ]; then mkdir -p node_modules/@types; ln -sfn $PWD/types/node node_modules/@types/node; [ -d types/undici-types ] && ln -sfn $PWD/types/undici-types node_modules/undici-types; fi
export SKIP_SETUP=1
NCPU=$(nproc 2>/dev/null || sysctl -n hw.ncpu 2>/dev/null || echo 4)
for j in $(seq 1 "$NCPU"); do CLAIM=claim CACHE=cache.$j bash run.sh "$@" > o.$j.txt 2>&1 & done
wait
F=$(cat o.*.txt | sed -n 's/^FAIL \([^ ]*\) .*/\1/p' | tr '\n' ' ')
cat o.*.txt | grep -v '^v2: [0-9]* passed' | awk -v f=" $F " '/^(PASS|FAIL) /{skip = ($1 == "FAIL")} !skip'
pass=$(cat o.*.txt | grep -c '^PASS '); fail=0
if [ -n "$F" ]; then
  echo "(re-running alone: $F)"
  CACHE=cache.r bash run.sh $F > o.retry 2>&1; grep -v '^v2: [0-9]* passed' o.retry
  pass=$((pass + $(grep -c '^PASS ' o.retry))); fail=$(grep -c '^FAIL ' o.retry)
fi
echo "v2: $pass passed, $fail failed"
[ "$fail" -eq 0 ]
SH
if [ -n "${V2_TRY_PREPARE:-}" ]; then exit 0; fi
# machine: TSN_BENCH_MACHINE, else this worktree's home pool machine (the lanes used to share one machine, serially)
if [ "${LOCAL:-}" = 1 ] || [ ! -f "$TSN/tools/remote-run.sh" ]; then
  (cd "$W" && MULTI=${MULTI:-} SINGLE=${SINGLE:-} SPLIT=${SPLIT:-} RTPGO=${RTPGO:-} KEEP_C=${KEEP_C:-} DIFF_LINES=${DIFF_LINES:-20} STRESS=${V2_STRESS:-1} OPT="${TSN_V2_OPT:-}" TSN_V2_TYPES="${TSN_V2_TYPES:-}" VFLAG="$([ "${V2_VERIFY:-1}" = 0 ] || echo -DTSN2_VERIFY)" bash par.sh)
  exit $?
fi
M=${TSN_BENCH_MACHINE:-$(cd "$TSN/tools" && python3 -c 'import ibx, remote_build; ms = ibx.Client().machines(); print(remote_build.home_machine(remote_build.pool_machines(ms), ibx.TSN)["id"])' 2>/dev/null)}
TSN_RR_NOLOCK=1 TSN_BENCH_MACHINE=${M:-$(python3 "$TSN/tools/ibx.py" default-machine bench)} bash "$TSN/tools/remote-run.sh" $W "MULTI=${MULTI:-} SINGLE=${SINGLE:-} SPLIT=${SPLIT:-} RTPGO=${RTPGO:-} KEEP_C=${KEEP_C:-} DIFF_LINES=${DIFF_LINES:-20} STRESS=${V2_STRESS:-1} OPT='${TSN_V2_OPT:-}' TSN_V2_TYPES='${TSN_V2_TYPES:-}' VFLAG='$([ "${V2_VERIFY:-1}" = 0 ] || echo -DTSN2_VERIFY)' bash par.sh"
