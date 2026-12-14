#!/usr/bin/env bash
# Bootstrap the TypeScript driver over the Rust compiler core and compare the results.
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"
stage0=${1:-${STAGE0:-target/release/tsn}}
stage0=$(command -v "$stage0") || { echo "bootstrap: cannot find STAGE0" >&2; exit 2; }
stage0=$(cd "$(dirname "$stage0")" && pwd)/$(basename "$stage0")
export TSN_CORE_BIN="$stage0"
export TSN_NO_TELEMETRY=1
entry=compiler/ts/cli.ts
out=${TSN_BOOTSTRAP_DIR:-/tmp/tsn-bootstrap}
mkdir -p "$out"
out=$(cd "$out" && pwd)
mkdir -p "$out/release"
scratch=$(mktemp -d "$out/smoke.XXXXXX")
trap 'rm -rf "$scratch"' EXIT

# Keep entry configs and runtime objects shared across the stages, while
# bypassing the executable cache for every measured compilation.
export TSN_CACHE_DIR=${TSN_CACHE_DIR:-"$out/cache"}
if [[ -z "${TSN_HOME:-}" ]]; then
    install=${HOME}/.tsn
    export TSN_HOME="$scratch/home"
    mkdir -p "$TSN_HOME"
    for part in rt tools lib; do ln -s "$root/$part" "$TSN_HOME/$part"; done
    for part in types net icu forge-rt; do
        if [[ -d "$install/$part" ]]; then ln -s "$install/$part" "$TSN_HOME/$part"; fi
    done
fi

if command -v sha256sum >/dev/null; then
    sha() { sha256sum "$@"; }
else
    sha() { shasum -a 256 "$@"; }
fi

strip_copy() {
    cp "$1" "$2"
    if [[ $(uname -s) = Darwin ]]; then
        strip -x "$2"
    else
        strip "$2"
    fi
}

TIMEFORMAT='%3R'
printf 'backend\tstage\tseconds\tbytes\tstripped_bytes\n' > "$out/timings.tsv"
build_stage() {
    local backend=$1 stage=$2 compiler=$3 target=$4
    shift 4
    local timer="$out/$backend-$stage.time" stripped="$target"
    { time "$compiler" build --no-cache -v "$@" "$entry" -o "$target" 2>&3; } 3>&2 2>"$timer"
    if [[ $backend == forge ]]; then
        stripped="$target.stripped"
        strip_copy "$target" "$stripped"
    fi
    printf '%s\t%s\t%s\t%s\t%s\n' "$backend" "$stage" "$(cat "$timer")" \
        "$(wc -c < "$target" | tr -d ' ')" "$(wc -c < "$stripped" | tr -d ' ')" | tee -a "$out/timings.tsv"
}

failures=0
compare() {
    local label=$1 left=$2 right=$3
    if cmp -s "$left" "$right"; then
        printf 'PASS %s\n' "$label"
    else
        printf 'FAIL %s (%s vs %s)\n' "$label" "$left" "$right" >&2
        failures=$((failures + 1))
    fi
}

for backend in forge release; do
    stages="$out"
    flags=()
    if [[ $backend == release ]]; then
        stages="$out/release"
        flags=(--release --strip)
    fi
    previous="$stage0"
    for n in 1 2 3; do
        target="$stages/tsn-stage$n"
        build_stage "$backend" "$n" "$previous" "$target" "${flags[@]}"
        previous="$target"
    done
    for n in 2 3; do
        "$stages/tsn-stage$n" build --emit-c "$entry" -o "$stages/stage$n.c"
    done
    sha "$stages/tsn-stage2" "$stages/tsn-stage3" "$stages/stage2.c" "$stages/stage3.c"
    compare "$backend native binary" "$stages/tsn-stage2" "$stages/tsn-stage3"
    compare "$backend emitted C" "$stages/stage2.c" "$stages/stage3.c"
    if [[ $backend == forge ]]; then
        sha "$stages/tsn-stage2.stripped" "$stages/tsn-stage3.stripped"
        compare "forge stripped binary" "$stages/tsn-stage2.stripped" "$stages/tsn-stage3.stripped"
    fi
done

cat > "$scratch/hello.ts" <<'TS'
import process from "node:process";
console.log("hello, " + process.argv.slice(2).join(" "));
TS
cat > "$scratch/bad.ts" <<'TS'
const value: number = "wrong";
console.log(value);
TS

parity() {
    local expected=$1 label=$2
    shift 2
    local original=0 native=0 release=0
    "$stage0" "$@" > "$scratch/original.out" 2> "$scratch/original.err" || original=$?
    "$out/tsn-stage2" "$@" > "$scratch/native.out" 2> "$scratch/native.err" || native=$?
    "$out/release/tsn-stage2" "$@" > "$scratch/release.out" 2> "$scratch/release.err" || release=$?
    local before=$failures
    for result in original native release; do
        if [[ $expected != "${!result}" ]]; then
            printf 'FAIL %s %s exit status (expected %s, got %s)\n' "$label" "$result" "$expected" "${!result}" >&2
            failures=$((failures + 1))
        fi
        if [[ $result == original ]]; then continue; fi
        for stream in out err; do
            if ! cmp -s "$scratch/original.$stream" "$scratch/$result.$stream"; then
                printf 'FAIL %s %s %s\n' "$label" "$result" "$stream" >&2
                diff -u "$scratch/original.$stream" "$scratch/$result.$stream" || true
                failures=$((failures + 1))
            fi
        done
    done
    if [[ $before == "$failures" ]]; then printf 'PASS %s (exit %s)\n' "$label" "$original"; fi
}

parity 0 version --version
parity 0 help --help
parity 0 run-help run --help
parity 0 "explain TSN1010" explain TSN1010
parity 0 "explain TSN2099" explain TSN2099
parity 0 "explain --list" explain --list
parity 2 "explain without code" explain
parity 0 "report dry run" report --dry-run --title test --category bug
parity 0 "check (clean)" check "$scratch/hello.ts"
parity 1 "check (diagnostic)" check --format json "$scratch/bad.ts"
parity 0 "audit JSON" audit --format json "$scratch/hello.ts"
parity 0 "run zero-config ESM with arguments" run "$scratch/hello.ts" -- bootstrap check
parity 0 "build release and strip" build --release --strip "$scratch/hello.ts" -o "$scratch/hello"

printf 'hello, bootstrap check\n' > "$scratch/expected.out"
for compiler in "$stage0" "$out/tsn-stage2" "$out/release/tsn-stage2"; do
    "$compiler" build --release --strip "$scratch/hello.ts" -o "$scratch/hello"
    "$scratch/hello" bootstrap check > "$scratch/program.out"
    compare "linked executable output from $compiler" "$scratch/expected.out" "$scratch/program.out"
done
for test in tests/v2/v2_0{1_basic,2_loops,3_objects,4_closures,5_arrays}.ts; do
    parity 0 "$test" run "$test"
done

node_bin=${NODE:-node}
[[ $("$node_bin" --version) == v24.* ]] || { echo "bootstrap: Node 24 required for parity checks" >&2; exit 2; }
for command in --help TSN1010; do
    args=("$command")
    if [[ $command == TSN1010 ]]; then args=(explain "$command"); fi
    "$stage0" "${args[@]}" > "$scratch/original.out"
    "$node_bin" "$entry" "${args[@]}" > "$scratch/node.out"
    compare "Node 24 $command" "$scratch/original.out" "$scratch/node.out"
done

printf 'Bootstrap results: %s (%s mismatches)\n' "$out" "$failures"
(( failures == 0 ))
