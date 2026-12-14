#!/bin/bash
# Usage: tools/sqlite-relax-ok.sh libtsn_net.a   Exit 0 only when the archive's SQLite object is read and has no
# relaxable GOT relocation (R_X86_64_GOTPCRELX / REX_GOTPCRELX): then a program linking it keeps ld's relaxation
# (tools/v2-libs.sh). Anything else (no SQLite member, ar or readelf failing, a GOTPCRELX) exits 1: --no-relax stays.
# GNU as >= 2.45 marks `push sqlite3_free@GOTPCREL(%rip)` (sqlite3_overload_function) relaxable and GNU ld (2.38, 2.44)
# relaxes that push into a call (sqlite3_open_v2 crashes); net/.cargo/config.toml assembles net's C without them.
# ($AR / $READELF: the tools, tools/test-sqlite-relax.sh)
L=$1
AR=${AR:-ar} READELF=${READELF:-readelf}
T=$(mktemp -d) || exit 1
trap 'rm -rf "$T"' EXIT
"$AR" t "$L" > "$T/members" 2> /dev/null || exit 1
M=$(awk '/(^|-)sqlite3\.o$/ { print; exit }' "$T/members")
[[ -n $M ]] || exit 1
"$AR" p "$L" "$M" > "$T/sq.o" 2> /dev/null && [[ -s $T/sq.o ]] || exit 1
"$READELF" -rW "$T/sq.o" > "$T/relocs" 2> /dev/null || exit 1
# (a readable object: its relocation sections are listed)
grep -q '^Relocation section' "$T/relocs" || exit 1
! grep -q 'GOTPCRELX' "$T/relocs"
