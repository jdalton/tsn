#!/bin/bash
# Test forge-cc.sh --glue with real C compilation and a tiny runtime header.
set -eu
src=$(cd "$(dirname "$0")" && pwd)
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
export T REAL_CC=${TSN_FORGE_CC:-$( [ "$(uname -s)" = Darwin ] && echo cc || echo gcc )}
export TSN_FORGE_CC=$T/cc TSN_CACHE_DIR=$T/cache TSN_FORGE_RTCACHE=$T/rtcache TSN_FORGE_HOTOPT=1 TSN_FORGE_PCH=1
mkdir -p "$T/tools/forge" "$T/rt" "$T/out.o.hot"
cp "$src/forge-cc.sh" "$T/tools/forge/"
printf '#!/bin/sh\necho "$T/unused.a"\n' > "$T/tools/forge/build-rt.sh"
cat > "$T/cc" <<'CC'
#!/bin/bash
set -eu
echo "$*" >> "$T/log"
if [ "$1" = --version ] && [ -n "${CC_TAG:-}" ]; then echo "$CC_TAG"; exit 0; fi
case " $* " in
  *" -x c-header "*)
    [ "${FAIL_PCH:-0}" = 0 ] || exit 1
    if [ "${RACE:-0}" = 1 ] && [ "$1" = -O1 ]; then
      # The hot compile must start before its PCH can finish.
      for ((i=0; i<100; i++)); do
        if [ -f "$T/direct" ]; then break; fi
        sleep 0.05
      done
      [ "$i" -lt 100 ] || exit 1
      sleep 0.2
      touch "$T/prepared"
    fi
    # Neither PCH may block starting the other. The timeout only bounds a
    # test failure: in a serial build one of the two barriers cannot pass.
    if [ "${PAIR:-0}" = 1 ]; then
      touch "$T/$1"
      for ((i=0; i<100; i++)); do
        if [ -f "$T/-O0" ] && [ -f "$T/-O1" ]; then break; fi
        sleep 0.05
      done
      [ "$i" -lt 100 ] || exit 1
    fi
    ;;
  *" $T/glue.c "*) [ "${FAIL_GLUE:-0}" = 0 ] || exit 1 ;;
  *" $T/out.o.hot/"*)
    if [ "${RACE:-0}" = 1 ]; then
      touch "$T/direct"
      [ "${FAIL_HOT:-0}" = 0 ] || exit 1
    fi
    if [ "${FAIL_GLUE:-0}" = 1 ]; then sleep 0.3; touch "$T/finished"; fi
    ;;
esac
exec "$REAL_CC" "$@"
CC
chmod +x "$T/cc" "$T/tools/forge/build-rt.sh"
cat > "$T/rt/tsn2_node.h" <<'HDR'
#ifndef HEADER
#define HEADER
#ifndef TSN2_MULTI
#error missing TSN2_MULTI
#endif
#endif
HDR
cat > "$T/glue.c" <<'GLUE'
#include "tsn2_node.h"
// tsn-forge-glue: cold
int glue(void) { return 1; }
GLUE
hot_unit() {
  cat > "$T/out.o.hot/$1.c" <<HOT
#include "tsn2_node.h"
#ifndef __OPTIMIZE__
#error hot unit lost optimization
#endif
int $1(void) { return $2; }
HOT
}
build_glue() {
  : > "$T/log"
  bash "$T/tools/forge/forge-cc.sh" --glue "$T/glue.c" "$T/out.o" "$@"
}
check_count() {
  local n
  n=$(grep -c -- "$1" "$T/log" || true)
  if [ "$n" != "$2" ]; then
    echo "expected $2 matches for $1, got $n" >&2
    cat "$T/log" >&2
    exit 1
  fi
}
hot_unit a 1
TSN_FORGE_JOBS=2 PAIR=1 build_glue
check_count '^--version$' 1
check_count ' -x c-header ' 2
check_count '^-O0 .* -x c-header ' 1
check_count '^-O1 .* -x c-header ' 1
check_count '^-O0 .* -include .*glue.c$' 1
check_count '^-O1 .* -include .*a.c$' 1

# The Linux cold glue and its PCH must agree on section flags. The hot unit
# and its PCH are independent and retain their original options.
if [ "$(uname -s)" = Linux ]; then
  check_count '^-O0 .* -ffunction-sections -fdata-sections .* -x c-header ' 1
  check_count '^-O0 .* -ffunction-sections -fdata-sections .*glue.c$' 1
  check_count '^-O1 .* -fdata-sections ' 0
fi

# Rebuild just the hot object. Both headers remain available.
hot_unit a 4
build_glue
check_count ' -x c-header ' 0
check_count '^-O1 .* -include .*a.c$' 1

# On Linux with spare slots, overlap the optimized compile and PCH
# creation. Even a failed hot compile must wait for its PCH worker.
if [ "$(uname -s)" = Linux ]; then
  (
    mkdir "$T/bin"
    printf '#!/bin/sh\necho 8\n' > "$T/bin/nproc"
    chmod +x "$T/bin/nproc"
    export PATH="$T/bin:$PATH" TSN_FORGE_JOBS=8 TSN_FORGE_RTCACHE=$T/race
    export TSN_CACHE_DIR=$T/fast
    RACE=1 build_glue
    test -f "$T/prepared"
    check_count '^--version$' 1
    check_count '^-O1 .* -x c-header ' 1
    check_count '^-O1 .* -include ' 0
    hot_unit a 5
    build_glue
    check_count ' -x c-header ' 0
    check_count '^-O1 .* -include .*a.c$' 1
    rm -f "$T/prepared" "$T/direct"
    export TSN_FORGE_RTCACHE=$T/error
    hot_unit a 6
    if RACE=1 FAIL_HOT=1 build_glue; then echo 'expected hot failure' >&2; exit 1; fi
    test -f "$T/prepared"
  )
  hot_unit a 4
fi

# Mixed hot, split cold and regex units. A new compiler version invalidates all
# four object caches and the headers, even when the archive path is unchanged.
(
  export TSN_FORGE_JOBS=2 TSN_CACHE_DIR=$T/mixed TSN_FORGE_RTCACHE=$T/headers
  mkdir "$T/out.o.rx"
  echo 'int rx(void) { return 1; }' > "$T/out.o.rx/r.c"
  touch "$T/rt/tsn2_rxm.h"
  printf '#include "tsn2_node.h"\nint cold(void) { return 2; }\n' > "$T/out.o.hot/cold1.c"
  for tag in first second; do
    CC_TAG=$tag build_glue
    check_count '^--version$' 1
    check_count ' -x c-header ' 3
    check_count '^-O0 .*cold1.c$' 1
    check_count '^-O1 .*a.c$' 1
    check_count '^-O0 .*glue.c$' 1
    check_count '^-O2 .*r.c$' 1
    rm "$T/out.glue.o" "$T/out.glue.o.key"
    touch -t 200101010000 "$TSN_CACHE_DIR/forge-hot/abc.o" "$TSN_CACHE_DIR/forge-glue/def.o"
    CC_TAG=$tag build_glue
    check_count ' -c ' 0
    test -s "$T/out.glue.o"
    test ! -f "$TSN_CACHE_DIR/forge-hot/abc.o"
    test ! -f "$TSN_CACHE_DIR/forge-glue/def.o"
  done
  rm -r "$T/out.o.rx" "$T/out.o.hot/cold1.c" "$T/out.glue.o" "$T/out.glue.o.key"
)

# Object hits need no headers, even if the PCH directory was evicted.
export TSN_FORGE_RTCACHE=$T/empty
build_glue
check_count ' -c ' 0
hot_unit b 2
hot_unit c 3
for mode in off flags fallback; do
  export TSN_CACHE_DIR="$T/cache-$mode"
  rm -f "$T/out.glue.o" "$T/out.glue.o.key"
  case $mode in
    off) TSN_FORGE_PCH=0 build_glue ;;
    flags) build_glue -DUSER_FLAG=1 ;;
    fallback) FAIL_PCH=1 build_glue ;;
  esac
  if [ "$mode" = fallback ]; then check_count ' -x c-header ' 2; else check_count ' -x c-header ' 0; fi
  check_count ' -include ' 0
  check_count '^-O1 .*\.c$' 3
  test -s "$T/out.glue.o"
done

# A failing foreground compile must return failure and still reap the hot jobs.
export TSN_CACHE_DIR=$T/fail
rm -f "$T/out.glue.o" "$T/out.glue.o.key"
if FAIL_GLUE=1 TSN_FORGE_PCH=0 build_glue; then echo 'expected glue failure' >&2; exit 1; fi
test -f "$T/finished"
echo 'ok: optimized hot units, PCH creation, reuse, bypass, fallback and failure cleanup'
