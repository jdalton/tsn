#!/bin/bash
# units-rt-check.sh — the runtime's state must exist once per program when it is built as translation units (docs/REPORT-units.md).
# Compiles every runtime header in units mode (-DTSN_UNITS) and lists file-scope variables that still have internal linkage, i.e. one
# copy per unit: each must be read-only data without identity (tables, strings) or be declared TSN_G (rt/tsn_rt.h). Also checks that
# the headers compile without implicit declarations in both modes. Exit 1 if a variable is not in the list of known per-unit tables.
#   tools/units-rt-check.sh        (local gcc is enough: it compiles headers only)
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
W=$(mktemp -d); trap 'rm -rf $W' EXIT
{ for h in regex normalize async intl bytes json check node segment worker http_parser net icu; do echo "#include \"tsn_$h.h\""; done; echo 'int main(void) { return 0; }'; } > $W/all.c
for m in "" "-DTSN_UNITS" "-DTSN_UNITS -DTSN_UNITS_IMPL"; do
  gcc $m -O0 -w -Werror=implicit-function-declaration -fno-toplevel-reorder -fkeep-static-consts -I"$TSN/rt" -c $W/all.c -o $W/all.o || { echo "units-rt-check: the runtime does not compile with '$m'"; exit 1; }
done
gcc -DTSN_UNITS -O0 -w -fno-toplevel-reorder -fkeep-static-consts -I"$TSN/rt" -c $W/all.c -o $W/all.o
# read-only tables and scratch buffers that may be per unit (no identity, no state that must be shared)
OK=" tsn_node_errs char_range_table unicode_prop_table "
bad=0
for s in $(nm $W/all.o | awk '$2 ~ /^[bd]$/ { print $3 }' | grep -v '\.[0-9]*$'); do
  [[ $OK == *" $s "* ]] && continue
  echo "units-rt-check: '$s' is a static variable of the runtime (one copy per unit): declare it TSN_G, or list it here if it is a read-only table"; bad=1
done
[[ $bad = 0 ]] && echo "units-rt-check: ok"
exit $bad
