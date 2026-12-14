#!/bin/bash
# tools/forge/test-cache-flags.sh — tools/forge/forge-cc.sh's caches across builds must not reuse an object compiled
# with what a user's flag read: a glue (and a cold unit of its) that returns INPUT from `--cc-flag -include flags.h`,
# compiled in two fresh build directories with flags.h changed between them, must return the new value.
set -eu
TSN=$(cd "$(dirname "$0")/../.." && pwd); CC=${TSN_FORGE_CC:-$( [ "$(uname -s)" = Darwin ] && echo cc || echo gcc )}
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
export TSN_CACHE_DIR=$T/cache
printf '#include <stdint.h>\nint main(void) { return INPUT; }\n// tsn-forge-glue: cold\n' > "$T/glue.c"
fail=0
for v in 1 2; do
  echo "#define INPUT $v" > "$T/flags.h"
  d=$T/b$v; mkdir -p "$d"; cp "$T/glue.c" "$d/out.c"
  bash "$TSN/tools/forge/forge-cc.sh" --glue "$d/out.c" "$d/out.o" -include "$T/flags.h" > /dev/null
  "$CC" -o "$d/prog" "$d/out.glue.o"
  set +e; "$d/prog"; got=$?; set -e
  if [ "$got" = "$v" ]; then echo "ok: build $v returns $got"; else echo "FAIL: build $v returns $got, expected $v"; fail=1; fi
done
exit $fail
