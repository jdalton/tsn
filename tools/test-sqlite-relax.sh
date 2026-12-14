#!/bin/bash
# tools/test-sqlite-relax.sh — tools/v2-libs.sh drops --no-relax for a SQLite program only when tools/sqlite-relax-ok.sh
# shows its libtsn_net.a safe: synthetic archives (a sqlite3.o with and without GOTPCRELX, none) and failing tools, also
# under `set -o pipefail`. Linux x86_64 (GNU as / ar / readelf).
set -u
TSN=$(cd "$(dirname "$0")/.." && pwd)
[[ $(uname -s) == Linux && $(uname -m) == x86_64 ]] || { echo "skip: Linux x86_64 only"; exit 0; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/tools" "$T/net/target/release"
cp "$TSN/tools/v2-libs.sh" "$TSN/tools/sqlite-relax-ok.sh" "$T/tools/"
# (many relocations after the GOTPCRELX: a reader that stops at the first match makes readelf's write fail, SIGPIPE)
{ printf '.text\nf: movq sqlite3_free@GOTPCREL(%%rip), %%rax\n   push sqlite3_free@GOTPCREL(%%rip)\n'
  for i in $(seq 20000); do printf '   call h%d\n' "$i"; done; } > "$T/s.s"
printf '.text\ng: ret\n' > "$T/o.s"
as -mrelax-relocations=yes "$T/s.s" -o "$T/abcd-sqlite3.o" && mkdir "$T/x" && cp "$T/abcd-sqlite3.o" "$T/x/" && ar rc "$T/old.a" "$T/x/abcd-sqlite3.o"
as -mrelax-relocations=no "$T/s.s" -o "$T/x/abcd-sqlite3.o" && ar rc "$T/new.a" "$T/x/abcd-sqlite3.o"
as "$T/o.s" -o "$T/x/other.o" && ar rc "$T/none.a" "$T/x/other.o"
printf '// tsn2-link: sqlite\n' > "$T/out.c"
fail=0
# check <archive> <want: relax|norelax> <label> [env...]
check() {
  local a=$1 want=$2 label=$3; shift 3
  cp "$T/$a" "$T/net/target/release/libtsn_net.a"
  local out got
  out=$(env "$@" bash "$T/tools/v2-libs.sh" "$T/out.c") || { echo "FAIL: $label: v2-libs.sh failed"; fail=1; return; }
  if [[ $out == *--no-relax* ]]; then got=norelax; else got=relax; fi
  if [[ $got == "$want" ]]; then echo "ok: $label ($got)"; else echo "FAIL: $label: $got, want $want"; fail=1; fi
}
for po in "" pipefail; do
  e=(); [[ -n $po ]] && e=(SHELLOPTS=pipefail)
  s=${po:+, pipefail}
  check new.a relax "archive without GOTPCRELX$s" ${e[@]+"${e[@]}"}
  check old.a norelax "archive with GOTPCRELX$s" ${e[@]+"${e[@]}"}
  check none.a norelax "no SQLite member$s" ${e[@]+"${e[@]}"}
  check new.a norelax "readelf fails$s" ${e[@]+"${e[@]}"} READELF=false
  check new.a norelax "readelf prints nothing$s" ${e[@]+"${e[@]}"} READELF=true
  check new.a norelax "ar fails$s" ${e[@]+"${e[@]}"} AR=false
done
exit $fail
