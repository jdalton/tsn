#!/bin/bash
# Run by tools/remote-pi.sh: tools/pi/cli-build.sh with a temporary stand-in for the one cli.ts site that still does not compile on
# master (2026-12-07): the typebox namespace class values in coding-agent's core/extensions/virtual-modules.ts (generic class used as a
# value, owned by w-m2f). The pi file is restored afterwards. Remove this script once that site compiles.
# Then tools/remote-pi.sh tools/pi/cc-errors.sh lists the gcc errors one per line with their C function.
F=packages/coding-agent/src/core/extensions/virtual-modules.ts
python3 - "$F" <<'PY'
import re, sys
p = sys.argv[1]
s = open(p).read()
s = re.sub(r': bundled[A-Za-z]+,', ': {} as unknown,', s)
open(p, 'w').write(s)
PY
git diff --stat
bash $TSN_HOME/tools/pi/cli-build.sh; rc=$?
git checkout -- "$F"
exit $rc
