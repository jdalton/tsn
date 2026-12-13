# Sourced by tests/run*.sh; used by tools/remote-gate.sh. Usage: tsn_shard_skip <name> && continue
#   TSN_SHARD=i/n   (0 <= i < n) run only the cases whose name hashes to slice i (spreads a suite over n machines)
#   TSN_QUICK=1     quick mode: run only the cases whose name contains one of TSN_PICK (comma-separated substrings)
#                   plus a deterministic TSN_SAMPLE percent (default 5; 0 = none) of the names, chosen by name hash, minus the
#                   known slow cases of tests/quick-slow.txt (TSN_QUICK_SLOW=1 keeps them)
#   TSN_CLAIM_DIR=d several processes share one slice: each case runs in whichever process claims it first (mkdir d/<name>)
#   TSN_SLOW=only|skip  run only / leave out the known slow cases of tests/quick-slow.txt (the full gate runs them as work items
#                   of their own, started first; applied before TSN_SHARD)
# Neither set = run everything.
# the body-level runtime-unsupported mode is off in the suites (compile-time refusal, as the cases expect; src/codegen/rtunsup.rs)
export TSN_STRICT_UNSUPPORTED=${TSN_STRICT_UNSUPPORTED-1}
# TSN_TIMES=<file>: the suites append "<suite> <case> <phase> <seconds>" lines (phases: build = tsn, cc = C compiler, run) for timing
# the gate (tools/remote-gate.py --times). tsn_tick <suite> <case> <phase>: the time since the previous tick of this process.
tsn_tick() { [[ -n "$TSN_TIMES" ]] || return 0; local now=${EPOCHREALTIME/,/.}; [[ -n "$3" && -n "$_TSN_T0" ]] && echo "$1 $2 $3 $(awk "BEGIN { printf \"%.2f\", $now - $_TSN_T0 }")" >> "$TSN_TIMES"; _TSN_T0=$now; }
TSN_SHARD_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
# Gate rule (decision 2026-12-07): a case listed in tests/gate-unsupported.txt for its suite that ends with a runtime
# TsnUnsupportedError (the body-level runtime-unsupported mode, src/codegen/rtunsup.rs) counts as "not supported", not FAIL: it got
# further than its compile-time refusal and stops explicitly where tsn cannot follow. A case NOT on that list that stops at runtime is
# still FAIL, so a passing test cannot regress into a stop unnoticed. Usage: tsn_known_rt_unsup <suite> <case> <stderr file>.
TSN_UNSUP_LIST="$TSN_SHARD_DIR/gate-unsupported.txt"
tsn_known_rt_unsup() {
  grep -q "TsnUnsupportedError" "$3" 2>/dev/null && [[ -f "$TSN_UNSUP_LIST" ]] && grep -qxF -- "$1 $2" "$TSN_UNSUP_LIST"
}
tsn_shard_skip() {
  local h; h=$(printf %s "$1" | cksum | cut -d' ' -f1)
  if [[ -n "$TSN_QUICK" ]]; then
    local keep=0 p
    if [[ $(( (h / 7) % 100 )) -lt ${TSN_SAMPLE:-5} ]]; then
      keep=1
      # the sample leaves out the known slow cases (tests/quick-slow.txt) unless TSN_QUICK_SLOW=1; a filter / changed file still picks them
      [[ -z "$TSN_QUICK_SLOW" && -f "$TSN_SHARD_DIR/quick-slow.txt" ]] && grep -qxF -- "$1" "$TSN_SHARD_DIR/quick-slow.txt" && keep=0
    fi
    if [[ -n "$TSN_PICK" ]]; then
      local IFS=,
      for p in $TSN_PICK; do [[ -n "$p" && "$1" == *"$p"* ]] && keep=1; done
    fi
    [[ $keep -eq 0 ]] && return 0
  fi
  if [[ -n "$TSN_SLOW" && -f "$TSN_SHARD_DIR/quick-slow.txt" ]]; then
    if grep -qxF -- "$1" "$TSN_SHARD_DIR/quick-slow.txt"; then [[ $TSN_SLOW == skip ]] && return 0
    else [[ $TSN_SLOW == only ]] && return 0; fi
  fi
  if [[ -n "$TSN_SHARD" ]]; then [[ $(( h % ${TSN_SHARD#*/} )) -ne ${TSN_SHARD%/*} ]] && return 0; fi
  # TSN_CLAIM_DIR: several processes run the same suite on the same slice and each takes the next case nobody has claimed yet
  # (mkdir is atomic), so a process that finishes early takes more cases instead of a fixed hash share (tools/remote-gate.sh)
  if [[ -n "$TSN_CLAIM_DIR" ]]; then mkdir -p "$TSN_CLAIM_DIR" 2>/dev/null; mkdir "$TSN_CLAIM_DIR/$1" 2>/dev/null || return 0; fi
  return 1
}
