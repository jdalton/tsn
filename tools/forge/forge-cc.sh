#!/bin/bash
# tools/forge/forge-cc.sh <glue.c> <forge.o> <exe> [gcc flags...] — link a --backend=forge program: the glue unit (the
# program's C without the functions Forge compiled, src/emit_forge.rs `glue`) compiled as one unit of a multi-unit program,
# Forge's object, the glue's hot units (<forge.o>.hot/*.c, below), the regular expression matchers' units (<forge.o>.rx/*.c, compiled
# in parallel with the glue, each cached by content in $TSN_CACHE_DIR/forge-rx), the runtime archive of the program's
# configuration (tools/forge/build-rt.sh) and the program's link set (tools/v2-libs.sh). The glue is compiled to GIMPLE
# (-flto) and optimized at the link in parallel partitions (-flto=<cores>): its gcc time is the C functions Forge does
# not cover, one unit (yaml: 11.6 -> 5.1 s). TSN_FORGE_LTO=0: plain -O2 object. A glue without such functions: -O0.
# tools/forge/forge-cc.sh --glue <glue.c> <forge.o> [gcc flags...]: only the glue's object (src/compile.rs runs it while
# Forge makes its object); a link then takes it while its key (the glue's text, the flags, the archive) still holds.
set -eu
# the C compiler: gcc on Linux, the system's clang on macOS; TSN_FORGE_CC: a cross compiler (aarch64-linux-gnu-gcc) for a
# TSN_FORGE_TRIPLE build
HOST_SM=$(uname -sm)
OS=${HOST_SM%% *}
if [ "$OS" = Darwin ]; then
  export CC=${TSN_FORGE_CC:-cc}; NCPU=$(sysctl -n hw.ncpu); GC=-Wl,-dead_strip
else
  export CC=${TSN_FORGE_CC:-gcc}; NCPU=$(nproc); GC=-Wl,--gc-sections
fi
# (TSN_FORGE_JOBS: the parallel compiles; opencode on 8 cores / 16 threads: 4 95 -> 106 s, 8 the same as 16)
JOBS=${TSN_FORGE_JOBS:-$NCPU}
if command -v sha1sum > /dev/null; then SHA=(sha1sum); else SHA=(shasum -a 1); fi
ONLY=0; if [ "$1" = --glue ]; then ONLY=1; shift; fi
if [ $ONLY = 1 ]; then OUTC=$1; OBJ=$2; EXE=; shift 2; else OUTC=$1; OBJ=$2; EXE=$3; shift 3; fi
# (the --glue run's compiles yield to Forge, mostly one thread then: opencode's optimizer pass 12 s alone, 30 s beside
# them at the same priority)
[ $ONLY = 0 ] || renice -n 10 -p $$ > /dev/null 2>&1 || true
TSN=$(cd "$(dirname "$0")/../.." && pwd); RT=$TSN/rt
# build-rt.sh sorts and deduplicates these definitions itself.
defs=$(grep -E '^#define TSN2_[A-Z0-9_]+ 1$' "$OUTC" | awk '{ print "-D" $2 "=1" }')
A=$("$TSN/tools/forge/build-rt.sh" $defs)
G=${OBJ%.o}.glue.o
# The caches across builds (the glue's object, its units', the matchers', the PCHs) are keyed by the C text, the flags'
# words, the compiler and the target; what a flag reads (`--cc-flag -include x.h`, a -I directory) is not tracked: with
# flags of the user's, a build keeps its objects in its own directory (no PCH).
# Query once per invocation, including the PCH lookup and its background build.
CC_VERSION=$($CC --version 2> /dev/null | head -1)
CCV=$(printf '%s\n' "$CC_VERSION" "$HOST_SM" "${TSN_FORGE_TRIPLE:-}" | "${SHA[@]}"); CCV=${CCV:0:16}
if [ $# = 0 ]; then XC=${TSN_CACHE_DIR:-$HOME/.cache/tsn}; else XC=$OBJ.cc; export TSN_FORGE_PCH=0; fi
# (clang: ThinLTO, parallel at the link by itself)
LTO=(); [ "${TSN_FORGE_LTO:-1}" = 0 ] || { [ "$OS" = Darwin ] && LTO=(-flto=thin) || LTO=(-flto); }
# (a glue whose code only runs once, src/emit_forge.rs `glue` "tsn-forge-glue: cold": -O0, no LTO, a plain link)
# Its runtime headers come precompiled (most of its compile time, 0.29 -> 0.13 s for marked): the glue's lines up to its last
# runtime #include, built once per those lines, the archive (the runtime's text and compiler), and the flags, in the cache;
# the glue's own #includes are then no-ops (include guards). TSN_FORGE_PCH=0: none.
if [ "$OS" = Darwin ]; then X=pch; else X=gch; fi
# mkpch <opt> <head text> [flags]: the directory of the head's PCH at that level (built once; none: no file in it)
peek=0
mkpch() {
  local opt=$1 hd=$2 pd hash; shift 2
  hash=$( (printf '%s\n' "$hd" "${A##*/}" "$*" "$CC_VERSION"; [ "$opt" = -O0 ] || echo "$opt") | "${SHA[@]}")
  pd=${TSN_FORGE_RTCACHE:-${XDG_CACHE_HOME:-$HOME/.cache}/tsn/forge-rt}/pch-${hash:0:16}
  # (built from its final path: clang's .pch records the header's path, and checks it and the runtime headers' times —
  # a header touched since fails the compile, which then goes again without the PCH and drops it)
  if [ $peek = 0 ] && [ ! -f "$pd/glue.h.$X" ]; then
    ( mkdir -p "$pd" &&
      if [ ! -f "$pd/glue.h" ]; then echo "$hd" > "$pd/glue.h.$$" && { ln "$pd/glue.h.$$" "$pd/glue.h" 2> /dev/null || true; }; rm -f "$pd/glue.h.$$"; fi &&
      if $CC $opt -ffp-contract=off -g1 -w ${1+"$@"} -DTSN2_MULTI -I "$RT" -x c-header -c -o "$pd/glue.h.$X.$$" "$pd/glue.h"; then
        mv -f "$pd/glue.h.$X.$$" "$pd/glue.h.$X"
      else
        rm -f "$pd/glue.h.$X.$$"
      fi ) || true
  fi
  echo "$pd"
}
OPT=-O2; PCH=(); SECTIONS=()
if grep -q '^// tsn-forge-glue: cold$' "$OUTC"; then
  OPT=-O0; LTO=()
  # At -O0 even unused header tables and math helpers end up in the glue.
  # Let the Linux linker's --gc-sections discard them independently.
  if [ "$OS" = Linux ]; then SECTIONS=(-ffunction-sections -fdata-sections); fi
fi
KEY=$( (cat "$OUTC"; echo "$*"; echo "$A"; echo "$CCV"; echo "$OPT ${LTO[*]:-}${SECTIONS[*]:-}") | "${SHA[@]}"); KEY=${KEY:0:40}
cc_glue() { $CC $OPT -ffp-contract=off -g1 "-ffile-prefix-map=$OUTD=/tsn-build" ${LTO[@]+"${LTO[@]}"} ${1+"$@"} -DTSN2_MULTI -DTSN2_MULTI_INLINE -I "$RT" -c -o "$G.$$" "$OUTC"; }
glue() {
  # Pass identical section flags to the PCH builder (and its key) and compiler.
  if [ ${#SECTIONS[@]} != 0 ]; then set -- "${SECTIONS[@]}" "$@"; fi
  local OUTD; OUTD=$(dirname "$OUTC")
  # Only on a glue cache miss. Build its header alongside the optimized units,
  # whose headers and optimization levels can differ from the glue's.
  if [ "$OPT" = -O0 ] && [ "${TSN_FORGE_PCH:-1}" != 0 ] && grep -q '^#include "tsn2_node.h"$' "$OUTC"; then
    PD=$(mkpch -O0 "$(awk '{ print } /^#include "tsn2_node.h"$/ { exit }' "$OUTC")" -DTSN2_MULTI_INLINE ${1+"$@"})
    [ -f "$PD/glue.h.$X" ] && PCH=(-include "$PD/glue.h")
  fi
  if [ ${#PCH[@]} != 0 ]; then
    # (gcc only warns of a PCH it cannot use, then reads the headers: an error instead, so it is dropped as clang's is)
    cc_glue -Winvalid-pch -Werror=invalid-pch ${1+"$@"} "${PCH[@]}" 2> /dev/null || { rm -f "$PD/glue.h.$X"; cc_glue -w ${1+"$@"}; }
  else
    cc_glue -w ${1+"$@"}
  fi
  mv -f "$G.$$" "$G"; echo "$KEY" > "$G.key"
  { cp "$G" "$GK.$$" && mv -f "$GK.$$" "$GK"; } 2> /dev/null || rm -f "$GK.$$"
}
# the glue's hot units (<forge.o>.hot/*.c, src/emit_forge_hot.rs: its functions but the run-once ones, each unit with only
# the declarations they name): optimized apart, in parallel with the glue (and Forge: the --glue run), each cached by
# content (with the archive's name: the runtime headers they include). TSN_FORGE_HOTOPT: the level (1: oxipng's units 3.0 s
# on 8 cores, -O2 5.0 s, for 1.5% of its run time).
# Also reap concurrent compiles on early failure (including a failed glue compile).
trap 'wait' EXIT
HOTO=(); HOTJ=; GC_DIRS=()
if [ -d "$OBJ.hot" ]; then
  HC=$XC/forge-hot; [ -d "$HC" ] || mkdir -p "$HC"
  # (a large cold glue's units, cold<k>.c, src/emit_forge_hot.rs `split_cold`: its data and run-once code, -O0)
  HO=-O${TSN_FORGE_HOTOPT:-1}
  # Most small programs have no split cold units. Hash each level only on first use.
  hsalt=; csalt=
  htodo=(); ctodo=()
  while read -r h f; do
    case ${f##*/} in
      cold*)
        [ -n "$csalt" ] || csalt=$(printf '%s\n' "$CCV" "-O0 $* -DTSN2_MULTI" "${A##*/}" | "${SHA[@]}")
        k=c${csalt:0:20}${h:0:20}; [ -f "$HC/$k.o" ] || ctodo+=("$f=$HC/$k.o") ;;
      *)
        [ -n "$hsalt" ] || hsalt=$(printf '%s\n' "$CCV" "$HO $* -DTSN2_MULTI" "${A##*/}" | "${SHA[@]}")
        k=${hsalt:0:20}${h:0:20}; [ -f "$HC/$k.o" ] || htodo+=("$f=$HC/$k.o") ;;
    esac
    HOTO+=("$HC/$k.o")
  done < <("${SHA[@]}" "$OBJ.hot"/*.c)
  # (the cache keeps what a build used in the last week: opencode's units are 400 MB a build)
  touch -c "${HOTO[@]}" 2> /dev/null || true
  GC_DIRS+=("$HC")
  # (their head, the glue's lines to its runtime #include, precompiled at their level: 0.19 s of a hot unit's 1.3 s. Not
  # TSN2_MULTI_INLINE: the runtime's functions called, not inlined — its hot helpers are `static inline` anyway — 18%
  # less compile, oxipng's run the same)
  hpch() {
    [ "${TSN_FORGE_PCH:-1}" != 0 ] && grep -q '^#include "tsn2_node.h"$' "$2" || return 0
    local d; d=$(mkpch "$1" "$(awk '{ print } /^#include "tsn2_node.h"$/ { exit }' "$2")" ${3+"${@:3}"})
    if [ -f "$d/glue.h.$X" ]; then echo "$d"; fi
  }
  if [ ${#htodo[@]} -gt 0 ] || [ ${#ctodo[@]} -gt 0 ]; then
    (
      HP=; CP=
      if [ ${#htodo[@]} -gt 0 ]; then
        # A lone optimized unit can finish sooner if it does not wait for
        # a missing PCH. Prepare it alongside the unit for the first edit.
        # Budget the extra compiler only for small builds on roomy hosts.
        if [ "$ONLY" = 1 ] && [ "$OS" = Linux ] && [ "$OPT" = -O0 ] && [ "${TSN_FORGE_PCH:-1}" != 0 ] &&
           [ ${#HOTO[@]} = 1 ] && [ "$NCPU" -ge 8 ] && [ "$JOBS" -ge 8 ]; then
          rx=("$OBJ.rx"/*.c)
          if [ ${#rx[@]} -le $((2 * JOBS)) ] && [ ${#rx[@]} -le $((2 * NCPU)) ]; then peek=1; fi
        fi
        HP=$(hpch "$HO" "${htodo[0]%%=*}" ${1+"$@"})
        if [ $peek = 1 ] && [ -z "$HP" ]; then
          trap 'wait' EXIT
          peek=0 hpch "$HO" "${htodo[0]%%=*}" ${1+"$@"} > /dev/null &
        fi
      fi
      [ ${#ctodo[@]} = 0 ] || CP=$(hpch -O0 "${ctodo[0]%%=*}" ${1+"$@"})
      # (the largest first: the cold units, then the hot ones)
      { for t in ${ctodo[@]+"${ctodo[@]}"}; do echo "-O0|$CP|$t"; done; for t in ${htodo[@]+"${htodo[@]}"}; do echo "$HO|$HP|$t"; done; } |
        xargs -P "$JOBS" -I{} sh -c 'lv=${1%%|*}; r=${1#*|}; hp=${r%%|*}; t=${r#*|}; f=${t%%=*}; o=${t#*=}; shift
          cc1() { $CC $lv -ffp-contract=off -g1 "-ffile-prefix-map='"$OBJ.hot"'=/tsn-build/hot" -w "$@" -DTSN2_MULTI -I "'"$RT"'" -c -o "$o.$$" "$f"; }
          { [ -n "$hp" ] && cc1 -Winvalid-pch -Werror=invalid-pch "$@" -include "$hp/glue.h" 2> /dev/null; } || cc1 "$@" && mv "$o.$$" "$o"' _ {} ${1+"$@"}
    ) &
    HOTJ=$!
  fi
fi
# the regular expression matchers' units (src/compile.rs writes them before Forge works: the --glue run compiles them
# while Forge makes its object; opencode's 4052 were 6.6 s after its glue)
RXO=(); RXJ=
if [ -d "$OBJ.rx" ]; then
  C=$XC/forge-rx; [ -d "$C" ] || mkdir -p "$C"
  # the key: the header the units include, the compiler and the flags (salt), then the unit (all hashed by one process: a
  # process per unit was 0.2 s of a 0.37 s link for marked's 255)
  salt=$( (echo "$CCV"; echo "$*"; cat "$RT/tsn2_rxm.h") | "${SHA[@]}"); salt=${salt:0:20}
  todo=()
  while read -r h f; do
    k=$salt${h:0:20}
    RXO+=("$C/$k.o")
    [ -f "$C/$k.o" ] || todo+=("$f=$C/$k.o")
  done < <("${SHA[@]}" "$OBJ.rx"/*.c)
  if [ ${#todo[@]} -gt 0 ]; then
    printf '%s\n' "${todo[@]}" | xargs -P "$JOBS" -I{} sh -c 'f=${1%%=*}; o=${1#*=}; shift; $CC -O2 -ffp-contract=off -w "$@" -I "'"$RT"'" -c -o "$o.$$" "$f" && mv "$o.$$" "$o"' _ {} ${1+"$@"} &
    RXJ=$!
  fi
fi
# (the glue's object, cached by its key: a rebuild whose glue did not change — an edit inside a function — links it again)
GD=$XC/forge-glue; [ -d "$GD" ] || mkdir -p "$GD"; GK=$GD/$KEY.o
GC_DIRS+=("$GD")
find "${GC_DIRS[@]}" -maxdepth 1 -name '*.o' ! -name '*[!0-9a-f]*.o' -mtime +7 -delete 2> /dev/null || true
if { [ -f "$G" ] && [ -f "$G.key" ] && [ "$(<"$G.key")" = "$KEY" ]; } ||
   { [ -f "$GK" ] && cp "$GK" "$G" 2> /dev/null && touch -c "$GK" && echo "$KEY" > "$G.key"; }; then
  if [ $ONLY = 1 ]; then [ -z "$HOTJ" ] || wait $HOTJ; [ -z "$RXJ" ] || wait $RXJ; exit 0; fi
  GLUE=
else
  [ ! -f "$G.key" ] || rm -f "$G.key"
  if [ $ONLY = 1 ]; then glue ${1+"$@"}; [ -z "$HOTJ" ] || wait $HOTJ; [ -z "$RXJ" ] || wait $RXJ; exit 0; fi
  glue ${1+"$@"} &
  GLUE=$!
fi
LIBS=$(bash "$TSN/tools/v2-libs.sh" "$OUTC")
[ -z "$GLUE" ] || wait $GLUE
[ -z "$HOTJ" ] || wait $HOTJ
[ -z "$RXJ" ] || wait $RXJ
if [ ${#LTO[@]} != 0 ]; then
  if [ "$OS" = Darwin ]; then LTO=(-O2 -ffp-contract=off -g1 -w -flto=thin ${1+"$@"}); else LTO=(-O2 -ffp-contract=off -g1 -w -flto="$NCPU" ${1+"$@"}); fi
fi
PARTS=(); [ -d "$OBJ.parts" ] && PARTS=("$OBJ.parts"/*.o)
exec $CC ${LTO[@]+"${LTO[@]}"} -o "$EXE" "$G" "$OBJ" ${PARTS[@]+"${PARTS[@]}"} ${HOTO[@]+"${HOTO[@]}"} ${RXO[@]+"${RXO[@]}"} "$A" $LIBS -lm $GC
