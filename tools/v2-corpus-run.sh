#!/bin/bash
# v2-corpus-run.sh — run one suite of the v2 corpus (tools/v2-corpus.sh runs this on the remote machines).
#
# For each program under tests/<suite>/: compile it with `TSN_V2=1 tsn build`, compile the generated C against rt, run it and
# compare with the reference output. The reference output is produced exactly as the v1 gate produces it (tests/run*.sh): Node with
# --experimental-strip-types and the case's own `// tsn-env:` env / `// tsn-node-flags:` flags, or the case's .expect / expected.txt /
# expect.txt file. Only the C build differs (v2 C, -I rt). Suites: see SUITES below.
#
# Prints one machine-readable record per case (fields separated by TAB, detail last):
#   __CASE__  <suite>  <name>  <status>  <detail>
# status:
#   P  pass (stdout byte-identical to the reference, exit status as the v1 suite requires)
#   U  `v2: X not supported yet` — the compiler refused explicitly; detail is X
#   B  tsn build failed for another reason (panic, type error, ...); detail is the first error line
#   C  the C compiler failed on the generated C; detail is the first error line
#   D  output differs; detail: want/got first line
#   X  the program crashed (non-zero exit / signal); detail is the exit code and the first stderr line
#   T  timeout (build or run)
#   R  "should be rejected" case: rejected, with the message the case expects
#   V  "should be rejected" case: rejected, but with another message; detail is that message
#   N  "should be rejected" case: not rejected (it compiled)
#   K  not counted: skipped (needs something not available) or v1-only semantics (documented in the detail)
#
# Usage (the environment tools/v2-corpus.py sets up): TSN=<worktree> TSN_TYPES_NODE=<@types/node> TSN_SHARD=i/n [TSN_CLAIM_DIR=d]
#   [TSN_QUICK=1 TSN_SAMPLE=pct TSN_PICK=a,b] tools/v2-corpus-run.sh <suite> [name filter]
# TSN_SHARD / TSN_CLAIM_DIR / TSN_QUICK / TSN_SAMPLE / TSN_PICK work as in tests/shard.sh: several processes share one slice, each
# takes the next case nobody has claimed (so a fast process takes more cases instead of idling).
set -u
TSN=${TSN:-$(cd "$(dirname "$0")/.." && pwd)}
. "$TSN/tests/shard.sh"
cd "$TSN/tests" || exit 1
BIN=${TSN_BIN:-$TSN/target/release/tsn}
SUITE=${1:?usage: v2-corpus-run.sh <suite> [name filter]}
FILTER=${2:-}
WORK=${TSN_V2_WORK:-.work-v2corpus}
mkdir -p "$WORK"
TYPES=${TSN_TYPES_NODE:-}
# shard.sh tests these with [[ -n "$X" ]] under `set -u`
TSN_SHARD=${TSN_SHARD:-}; TSN_SLOW=${TSN_SLOW:-}; TSN_QUICK=${TSN_QUICK:-}; TSN_QUICK_SLOW=${TSN_QUICK_SLOW:-}
TSN_PICK=${TSN_PICK:-}; TSN_SAMPLE=${TSN_SAMPLE:-5}; TSN_CLAIM_DIR=${TSN_CLAIM_DIR:-}
# per-suite claim dir: the case name alone (what tests/shard.sh claims) collides across suites
[ -n "$TSN_CLAIM_DIR" ] && TSN_CLAIM_DIR=$TSN_CLAIM_DIR/$SUITE
export ASAN_OPTIONS=${ASAN_OPTIONS:-detect_leaks=0}
# the C build of v2 output: rt holds tsn2.h/tsn2_obj.h (header-only for now).
# -fno-strict-aliasing like the product build (tools/cc.sh): the generated C does not follow C's type-based aliasing rules.
CC_ARGS=(-O2 -fno-strict-aliasing -w -ffp-contract=off "-I$TSN/rt")
# TSN_V2_CFLAGS: extra C flags (e.g. -DTSN2_VERIFY: every prediction the code relies on is checked at run time)
[ -n "${TSN_V2_CFLAGS:-}" ] && CC_ARGS+=(${TSN_V2_CFLAGS})

rec() {  # rec <name> <status> <detail>
  printf '__CASE__\t%s\t%s\t%s\t%s\n' "$SUITE" "$1" "$2" "$(printf '%s' "${3-}" | tr '\t\n' '  ' | cut -c1-400)"
}
# `error TSN2V2: main.ts:3:5: v2: <what> not supported yet (Kind::X)` -> `<what> not supported yet (Kind::X)`
unsup_reason() { sed -n 's/.*v2: \(.*\)$/\1/p' "$1" 2>/dev/null | head -1; }
first_error() { grep -v '^生成\|^tsn: wrote \|^$' "$1" 2>/dev/null | head -1 | cut -c1-300; }
build_fail() {  # build_fail <dir> <name>: record a failed tsn build
  # v2's own refusals come either as `v2: <what> not supported yet (Kind)` or as a bare `error TSN2V2: <what>` (e.g. "operator
  # BarBarEqualsToken", "v2: cannot find module"); both are explicit v2 limits, not crashes.
  local u; u=$(unsup_reason "$1/build.log")
  [ -n "$u" ] && { rec "$2" U "$u"; return; }
  u=$(sed -n 's/^error TSN2V2: //p' "$1/build.log" | head -1)
  [ -n "$u" ] && { rec "$2" U "$u"; return; }
  # a type check / project loading error: the shared tsrs front end refuses it, so v1 refuses the same programs (not a v2 gap)
  if grep -qE '^error(\[[A-Z]*[0-9]+\]| [A-Z]*[0-9]+):' "$1/build.log"; then rec "$2" F "$(first_error "$1/build.log")"; return; fi
  rec "$2" B "$(first_error "$1/build.log")"
}
v2_build() {  # v2_build <dir> [extra build env]  -> build.log, out.c
  ( cd "$1" && env ${2:-} TSN_V2=1 TSN_OUT=out.c timeout 60 "$BIN" build tsconfig.json > build.log 2>&1 )
}
try_build() {  # try_build <dir> <name> [build env] -> 0 compiled, 1 recorded
  v2_build "$1" "${3-}"; local rc=$?
  [ $rc -eq 0 ] && return 0
  if [ $rc -eq 124 ]; then rec "$2" T "build timeout (60 s)"; else build_fail "$1" "$2"; fi
  return 1
}
# the program is one unit of a multi-unit program, linked against the runtime's unit compiled once per runtime text, flags
# and configuration (tools/v2-rt-obj.sh, cached on the machine): ~1 s per small program at -O2 instead of ~8 s with the
# whole runtime in its unit — and a change to rt (which misses every entry of tools/cc-cache.sh) costs that, not the
# runtime's compile per program. TSN_V2_SINGLE=1: the one-file build (everything `static`, as `tsn build` makes it).
[ -z "${TSN_V2_SINGLE:-}" ] && export V2_RTHASH=${V2_RTHASH:-$( (cd "$TSN/rt" && find . -type f | LC_ALL=C sort | xargs md5sum; gcc --version | head -1) | md5sum | cut -c1-16)}
v2_cc() {  # v2_cc <dir>: compiles out.c -> prog, cc.log (-lm after out.c: libraries must follow the objects; the program's
  # link set, tools/v2-libs.sh, in between)
  if [ -n "${TSN_V2_SINGLE:-}" ]; then
    ( cd "$1" && L=$("$TSN/tools/v2-libs.sh" out.c 2> cc.log) && "$TSN/tools/cc-cache.sh" gcc "${CC_ARGS[@]}" -o prog out.c $L -lm > cc.log 2>&1 )
  else
    ( cd "$1" && R=$("$TSN/tools/v2-rt-obj.sh" out.c "${CC_ARGS[@]}" 2> cc.log) && L=$("$TSN/tools/v2-libs.sh" out.c 2>> cc.log) \
      && "$TSN/tools/cc-cache.sh" gcc "${CC_ARGS[@]}" -DTSN2_MULTI -o prog out.c "$R" $L -lm > cc.log 2>&1 )
  fi
}
try_cc() {  # try_cc <dir> <name> -> 0 compiled, 1 recorded
  v2_cc "$1" && return 0
  # the cause first: compiler diagnostics before the linker's "collect2: error: ld returned 1" summary
  local e; e=$(grep -E 'error:' "$1/cc.log" 2>/dev/null | grep -v 'collect2: error: ld' | head -1)
  [ -n "$e" ] || e=$(grep -E 'undefined reference|error ' "$1/cc.log" 2>/dev/null | head -1)
  rec "$2" C "$(printf '%s' "$e" | cut -c1-300)"
  return 1
}
# first line of each output, plus the line counts
diff_detail() {  # diff_detail <want file> <got file>
  printf 'want (%s lines) "%s" got (%s lines) "%s"' "$(wc -l < "$1")" "$(head -1 "$1" | cut -c1-70)" \
    "$(wc -l < "$2")" "$(head -1 "$2" | cut -c1-70)"
}
crash_detail() {  # crash_detail <code> <stderr file>
  printf 'exit %s: %s' "$1" "$(head -1 "$2" 2>/dev/null | cut -c1-200)"
}
skip_case() { [ -n "$FILTER" ] && [[ $1 != *"$FILTER"* ]] && return 0; tsn_shard_skip "$1"; }

# ------------------------------------------------------------------ suites
# cases: the big single-file suite (tests/run.sh). Reference: Node, or <name>.expect; `// tsn-env:`, `// tsn-node-flags:`,
# `// tsn-config: strict-false`, `// tsn-build-env:` as in tests/run.sh.
suite_cases() {
  local f name d envs strict nflags benvs code stop
  for f in cases/*.ts; do
    name=$(basename "$f" .ts)
    skip_case "$name" && continue
    d=$WORK/cases/$name; rm -rf "$d"; mkdir -p "$d"; cp "$f" "$d/main.ts"
    envs=$(sed -n 's#^// tsn-env: ##p' "$f" | head -1)
    strict=true; head -1 "$f" | grep -q 'tsn-config: strict-false' && strict='false, "noImplicitAny": true'
    echo '{ "compilerOptions": { "strict": '"$strict"', "target": "esnext", "module": "nodenext", "noEmit": true }, "files": ["main.ts"] }' > "$d/tsconfig.json"
    nflags=$(sed -n 's#^// tsn-node-flags: ##p' "$f" | head -1)
    if [ -f "${f%.ts}.expect" ]; then cp "${f%.ts}.expect" "$d/node.txt"
    else ( cd "$d" && env $envs timeout 60 node ${nflags:---experimental-strip-types} main.ts > node.txt 2>/dev/null ); fi
    benvs=$(sed -n 's#^// tsn-build-env: ##p' "$f" | head -1)
    try_build "$d" "$name" "$benvs" || continue
    try_cc "$d" "$name" || continue
    ( cd "$d" && env $envs timeout 10 ./prog > tsn.txt 2> err.txt ); code=$?
    # `// tsn-expect-stop:`: v1 stops explicitly after printing the reference output (a checked value its representation cannot hold).
    # v2 has no such runtime-unsupported mechanism yet, so such a case is not comparable, not a crash.
    stop=$(sed -n 's#^// tsn-expect-stop: ##p' "$f" | head -1)
    if [ -n "$stop" ] && [ $code -ne 0 ]; then
      if cmp -s "$d/tsn.txt" "$d/node.txt"; then rec "$name" K "v1-only tsn-expect-stop: stopped with exit $code after the expected output"
      else rec "$name" D "$(diff_detail "$d/node.txt" "$d/tsn.txt")"; fi
      continue
    fi
    [ $code -eq 124 ] && { rec "$name" T "run timeout (10 s)"; continue; }
    [ $code -ne 0 ] && { rec "$name" X "$(crash_detail $code "$d/err.txt")"; continue; }
    if cmp -s "$d/tsn.txt" "$d/node.txt"; then rec "$name" P ""; else rec "$name" D "$(diff_detail "$d/node.txt" "$d/tsn.txt")"; fi
  done
}

# cases-async, cases-async-edge (tests/run-async.sh): exit codes are compared as zero vs non-zero, stdout byte for byte
suite_async() {
  local f name d code ncode
  for f in "$SUITE"/*.ts; do
    name=$(basename "$f" .ts)
    skip_case "$name" && continue
    d=$WORK/$SUITE/$name; rm -rf "$d"; mkdir -p "$d"; cp "$f" "$d/main.ts"
    echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "nodenext", "noEmit": true }, "files": ["main.ts"] }' > "$d/tsconfig.json"
    ( cd "$d" && timeout 60 node --experimental-strip-types main.ts > node.txt 2>/dev/null ); ncode=$?
    try_build "$d" "$name" || continue
    try_cc "$d" "$name" || continue
    ( cd "$d" && timeout 10 ./prog > tsn.txt 2> err.txt ); code=$?
    [ $code -eq 124 ] && { rec "$name" T "run timeout (10 s)"; continue; }
    if [ $code -ne 0 ] && [ $ncode -eq 0 ]; then rec "$name" X "$(crash_detail $code "$d/err.txt")"; continue; fi
    if [ $code -eq 0 ] && [ $ncode -ne 0 ]; then rec "$name" D "Node exits $ncode, tsn exits 0"; continue; fi
    if cmp -s "$d/tsn.txt" "$d/node.txt"; then rec "$name" P ""; else rec "$name" D "$(diff_detail "$d/node.txt" "$d/tsn.txt")"; fi
  done
}

# cases-multi, cases-multi-extra (tests/run-multi.sh): one directory per program, entry point main.ts
suite_multi() {
  local src name d nflags code x
  for src in "$SUITE"/*/; do
    [ -f "$src/main.ts" ] || continue
    name=$(basename "$src")
    skip_case "$name" && continue
    d=$WORK/$SUITE/$name; rm -rf "$d"; mkdir -p "$d"; cp "$src"/*.ts "$d"/
    ls "$src"/*.json 2>/dev/null | grep -v /tsconfig.json | xargs -r cp -t "$d"/
    for x in "$src"/*.js "$src"/*.cjs "$src"/*.mjs "$src"/*/; do [ -e "$x" ] && [ "$(basename "$x")" != hints ] && cp -r "$x" "$d"/; done
    [ -d "$src/hints" ] && cp -r "$src/hints" "$d"/
    echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "esnext", "moduleResolution": "bundler", "allowImportingTsExtensions": true, "noEmit": true }, "files": ["main.ts"] }' > "$d/tsconfig.json"
    [ -f "$src/tsconfig.json" ] && cp "$src/tsconfig.json" "$d/tsconfig.json"
    nflags=$(sed -n 's#^// tsn-node-flags: ##p' "$d/main.ts" | head -1)
    if [ -f "$src/expected.txt" ]; then cp "$src/expected.txt" "$d/node.txt"
    else ( cd "$d" && timeout 60 node ${nflags:---experimental-strip-types} main.ts > node.txt 2>/dev/null ); fi
    try_build "$d" "$name" || continue
    try_cc "$d" "$name" || continue
    ( cd "$d" && timeout 10 ./prog > tsn.txt 2> err.txt ); code=$?
    [ $code -eq 124 ] && { rec "$name" T "run timeout (10 s)"; continue; }
    [ $code -ne 0 ] && { rec "$name" X "$(crash_detail $code "$d/err.txt")"; continue; }
    if cmp -s "$d/tsn.txt" "$d/node.txt"; then rec "$name" P ""; else rec "$name" D "$(diff_detail "$d/node.txt" "$d/tsn.txt")"; fi
  done
}

# cases-node (tests/run-node.sh): single files and directory programs, @types/node, `// tsn-lib:`, import.meta projects
suite_node() {
  local f name d ext lib code
  mkdir -p "$WORK/cases-node/node_modules/@types"
  [ -n "$TYPES" ] && ln -sfn "$TYPES" "$WORK/cases-node/node_modules/@types/node"
  [ -n "$TYPES" ] && [ -d "$TYPES/../../undici-types" ] && ln -sfn "$(cd "$TYPES/../../undici-types" && pwd)" "$WORK/cases-node/node_modules/undici-types"
  for f in cases-node/*.ts cases-node/*/main.ts; do
    [ -f "$f" ] || continue
    if [[ $f == */main.ts ]]; then name=$(basename "$(dirname "$f")"); else name=$(basename "$f" .ts); fi
    skip_case "$name" && continue
    d=$WORK/cases-node/$name; rm -rf "$d"; mkdir -p "$d"
    if [[ $f == */main.ts ]]; then cp "$(dirname "$f")"/*.ts "$d"/; else cp "$f" "$d/main.ts"; fi
    ext=""; [[ $f == */main.ts ]] && ext='"allowImportingTsExtensions": true, '
    lib=$(sed -n 's#^// tsn-lib: ##p' "$f" | head -1); [ -n "$lib" ] && lib="\"lib\": [\"${lib//,/\",\"}\"], "
    grep -q '^// 库：esnext$' "$d/main.ts" && lib='"lib": ["esnext"], '
    echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "nodenext", '"$ext$lib"'"noEmit": true, "types": ["node"] }, "files": ["main.ts"] }' > "$d/tsconfig.json"
    if grep -q "import\.meta" "$d"/*.ts; then echo '{ "type": "module" }' > "$d/package.json"; else rm -f "$d/package.json"; fi
    if [ -f "${f%.ts}.expect" ]; then cp "${f%.ts}.expect" "$d/node.txt"
    else ( cd "$d" && timeout 60 node --experimental-strip-types main.ts > node.txt 2>/dev/null ); fi
    try_build "$d" "$name" || continue
    try_cc "$d" "$name" || continue
    ( cd "$d" && timeout 30 ./prog > tsn.txt 2> err.txt ); code=$?
    [ $code -eq 124 ] && { rec "$name" T "run timeout (30 s)"; continue; }
    [ $code -ne 0 ] && { rec "$name" X "$(crash_detail $code "$d/err.txt")"; continue; }
    if cmp -s "$d/tsn.txt" "$d/node.txt"; then rec "$name" P ""; else rec "$name" D "$(diff_detail "$d/node.txt" "$d/tsn.txt")"; fi
  done
}

# cases-npm (tests/run-npm.sh): directory programs importing (vendored) npm packages; expect-reject.txt = must be refused
suite_npm() {
  local src name d want code benv u
  mkdir -p "cases-npm/node_modules/@types"
  [ -n "$TYPES" ] && ln -sfn "$TYPES" "cases-npm/node_modules/@types/node"
  [ -n "$TYPES" ] && [ -d "$TYPES/../../undici-types" ] && ln -sfn "$(cd "$TYPES/../../undici-types" && pwd)" "cases-npm/node_modules/undici-types"
  for src in cases-npm/*/; do
    [ -f "$src/main.ts" ] || continue
    name=$(basename "$src")
    skip_case "$name" && continue
    d=$WORK/cases-npm/$name; rm -rf "$d"; mkdir -p "$d"; cp "$src"/*.ts "$d"/; [ -f "$src/package.json" ] && cp "$src/package.json" "$d"/
    ln -s "$TSN/tests/cases-npm/node_modules" "$d/node_modules"
    echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "nodenext", "allowImportingTsExtensions": true, "noEmit": true, "types": ["node"] }, "files": ["main.ts"] }' > "$d/tsconfig.json"
    if [ -f "$src/expect-reject.txt" ]; then
      want=$(head -1 "$src/expect-reject.txt")
      v2_build "$d"; local rc=$?
      if [ $rc -eq 0 ]; then rec "$name" N "not rejected (compiled)"
      elif grep -qF -- "$want" "$d/build.log"; then rec "$name" R ""
      else u=$(unsup_reason "$d/build.log"); [ -n "$u" ] && rec "$name" V "v2 refused for another reason: $u" || rec "$name" V "$(first_error "$d/build.log")"; fi
      continue
    fi
    if [ -f "$src/expect.txt" ]; then cp "$src/expect.txt" "$d/node.txt"
    else ( cd "$d" && timeout 60 node --experimental-strip-types main.ts > node.txt 2>/dev/null ); fi
    benv=""; [ -f "$src/build-env" ] && benv=$(tr '\n' ' ' < "$src/build-env")
    try_build "$d" "$name" "$benv" || continue
    try_cc "$d" "$name" || continue
    ( cd "$d" && timeout 10 ./prog > tsn.txt 2> err.txt ); code=$?
    [ $code -eq 124 ] && { rec "$name" T "run timeout (10 s)"; continue; }
    [ $code -ne 0 ] && { rec "$name" X "$(crash_detail $code "$d/err.txt")"; continue; }
    if cmp -s "$d/tsn.txt" "$d/node.txt"; then rec "$name" P ""; else rec "$name" D "$(diff_detail "$d/node.txt" "$d/tsn.txt")"; fi
  done
}

# A cases-reject program v2 compiles: many v1 refusals exist only because v1 could not express the dynamic behaviour, which
# v2's object model runs as Node does. So it is run and compared with Node like any other case: same stdout and the same
# zero / non-zero exit status = pass. tsn compiles every file strict (tsc emits "use strict"), so a file without import /
# export (Node runs it as sloppy CommonJS) is run by Node with "use strict" prepended (in a copy of the case directory).
# A v2 runtime "not supported yet" (a line on stderr; exit 70, or the Error it threw) is unsupported.
reject_run() {  # reject_run <dir> <name>
  local d name=$2 nd code ncode
  d=$(cd "$1" && pwd); nd=$d
  if ! grep -qE '^[[:space:]]*(import|export)[[:space:]{*]' "$d/main.ts"; then
    nd=$d/.strict; mkdir -p "$nd"; (cd "$d" && find . -maxdepth 1 -mindepth 1 ! -name .strict ! -name build.log ! -name out.c -exec cp -r {} "$nd"/ \;)
    { echo '"use strict";'; cat "$d/main.ts"; } > "$nd/main.ts"
  fi
  ( cd "$nd" && timeout 60 node --experimental-transform-types --no-warnings main.ts > "$d/node.txt" 2> "$d/node.err" ); ncode=$?   # (enums, namespaces)
  # Node cannot load the program (a tsn-only module such as tsn:reflect, a path only tsn resolves): no reference to compare
  if [ $ncode -ne 0 ] && grep -qE 'ERR_UNSUPPORTED_ESM_URL_SCHEME|ERR_MODULE_NOT_FOUND|ERR_UNKNOWN_BUILTIN_MODULE' "$d/node.err"; then
    rec "$name" K "compiles; Node cannot load it ($(grep -m1 -oE 'ERR_[A-Z_]+' "$d/node.err")), no reference output"; return
  fi
  try_cc "$d" "$name" || return
  ( cd "$d" && timeout 30 ./prog > tsn.txt 2> err.txt ); code=$?
  [ $code -eq 124 ] && { rec "$name" T "run timeout (30 s)"; return; }
  [ $code -ne 0 ] && grep -q '^v2: .* not supported yet$' "$d/err.txt" && { rec "$name" U "$(grep -m1 -o 'v2: .*not supported yet' "$d/err.txt" "$d/tsn.txt" | head -1 | sed 's/^[^:]*://' | cut -c1-200)"; return; }
  if [ $code -ne 0 ] && [ $ncode -eq 0 ]; then rec "$name" X "$(crash_detail $code "$d/err.txt")"; return; fi
  if [ $code -eq 0 ] && [ $ncode -ne 0 ]; then rec "$name" D "exit 0, Node exits $ncode; $(diff_detail "$d/node.txt" "$d/tsn.txt")"; return; fi
  if cmp -s "$d/tsn.txt" "$d/node.txt"; then rec "$name" P ""; else rec "$name" D "$(diff_detail "$d/node.txt" "$d/tsn.txt")"; fi
}

# cases-reject (tests/run-reject.sh): the program must be refused, with the message the case names. `// 期望运行时报错：` cases must
# compile and stop at run time with the case's stdout/exit status/stderr text (v1's runtime-unsupported mode).
suite_reject() {
  local f name d want old_want rwant cenv wcode envv code u
  for f in cases-reject/*.ts cases-reject/*/main.ts; do
    [ -f "$f" ] || continue
    name=$(basename "$f" .ts); [[ $name == main ]] && name=$(basename "$(dirname "$f")")
    skip_case "$name" && continue
    want=$(head -1 "$f" | sed -n 's/^\/\/ expect-error: //p'); old_want=""
    [ -z "$want" ] && { old_want=$(head -1 "$f" | sed -n 's/^\/\/ 期望报错：//p'); want=$old_want; }
    d=$WORK/cases-reject/$name; rm -rf "$d"; mkdir -p "$d"; cp "$f" "$d/main.ts"
    echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "nodenext", "noEmit": true }, "files": ["main.ts"] }' > "$d/tsconfig.json"
    [[ $(basename "$f") == main.ts ]] && cp -r "$(dirname "$f")"/. "$d"/
    if grep -q '^// tsn-types: node' "$f"; then
      mkdir -p "$d/node_modules/@types"; ln -sfn "$TYPES" "$d/node_modules/@types/node"
      [ -d "$TYPES/../../undici-types" ] && ln -sfn "$(cd "$TYPES/../../undici-types" && pwd)" "$d/node_modules/undici-types"
      echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "nodenext", "noEmit": true, "types": ["node"] }, "files": ["main.ts"] }' > "$d/tsconfig.json"
    fi
    rwant=$(head -1 "$f" | sed -n 's/^\/\/ 期望运行时报错：//p')
    if [ -n "$rwant" ]; then
      cenv=$(grep -m1 '^// 编译环境：' "$f" | sed 's/^\/\/ 编译环境：//')
      try_build "$d" "$name" "$cenv" || continue
      try_cc "$d" "$name" || continue
      wcode=$(grep -m1 '^// 退出码：' "$f" | sed 's/^\/\/ 退出码：//'); wcode=${wcode:-0}
      envv=$(grep -m1 '^// 环境：' "$f" | sed 's/^\/\/ 环境：//')
      ( cd "$d" && env $envv timeout 30 ./prog > out.txt 2> err.txt ); code=$?
      [ $code -eq 124 ] && { rec "$name" T "run timeout (30 s)"; continue; }
      if [ $code -ne "$wcode" ]; then rec "$name" X "exit $code (expected $wcode): $(head -1 "$d/err.txt" | cut -c1-200)"
      elif ! cmp -s "$d/out.txt" "cases-reject/$name.stdout"; then rec "$name" D "stdout differs from $name.stdout"
      elif ! grep -qF -- "$rwant" "$d/err.txt" "$d/out.txt"; then rec "$name" D "did not report: $rwant"
      else rec "$name" P ""; fi
      continue
    fi
    if v2_build "$d"; then reject_run "$d" "$name"; continue; fi
    if [ -n "$want" ] && grep -v 'note: original message: ' "$d/build.log" | grep -qF -- "$want"; then rec "$name" R ""; continue; fi
    if [ -n "$old_want" ] && grep 'note: original message: ' "$d/build.log" | grep -qF -- "$want"; then rec "$name" R ""; continue; fi
    u=$(unsup_reason "$d/build.log")
    if [ -n "$u" ]; then rec "$name" V "v2 refused for another reason: $u"; else rec "$name" V "$(first_error "$d/build.log")"; fi
  done
}

# cases-net (tests/run-net.sh): network programs. v2 has no fetch/built-ins yet, so almost all of them are refused at build time; a
# program that does compile is not run here (it needs tests/run-net.sh's local HTTP/HTTPS server), it is reported as not counted.
suite_net() {
  local f name d
  mkdir -p "$WORK/cases-net/node_modules/@types"
  [ -n "$TYPES" ] && ln -sfn "$TYPES" "$WORK/cases-net/node_modules/@types/node"
  [ -n "$TYPES" ] && [ -d "$TYPES/../../undici-types" ] && ln -sfn "$(cd "$TYPES/../../undici-types" && pwd)" "$WORK/cases-net/node_modules/undici-types"
  for f in cases-net/*.ts; do
    name=$(basename "$f" .ts)
    skip_case "$name" && continue
    d=$WORK/cases-net/$name; rm -rf "$d"; mkdir -p "$d"; cp "$f" "$d/main.ts"
    echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "nodenext", "noEmit": true, "types": ["node"] }, "files": ["main.ts"] }' > "$d/tsconfig.json"
    try_build "$d" "$name" || continue
    rec "$name" K "compiles; not run (needs tests/run-net.sh's local server; the v2 corpus does not wire it yet)"
  done
}

# ------------------------------------------------------------------ dispatch
SUITES="cases cases-node cases-async cases-npm cases-multi cases-multi-extra cases-reject cases-async-edge cases-net"
case "$SUITE" in
  cases)            suite_cases ;;
  cases-async|cases-async-edge) suite_async ;;
  cases-multi|cases-multi-extra) suite_multi ;;
  cases-node)       suite_node ;;
  cases-npm)        suite_npm ;;
  cases-reject)     suite_reject ;;
  cases-net)        suite_net ;;
  -h|--help)        sed -n '2,30p' "$0"; exit 0 ;;
  *)                echo "unknown suite $SUITE (known: $SUITES)" >&2; exit 2 ;;
esac
exit 0
