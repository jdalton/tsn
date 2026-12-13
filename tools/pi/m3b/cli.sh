# Scouting: pi's cli.ts with the two stand-ins of tools/pi/scratch/hack.sh (other workers' errors), tsn build + gcc only, in a private
# output dir; prints the gcc error tally (by enclosing function kind and message) and keeps nothing. GREP=<re>: also show matching errors.
O=/data/home/census/m3b-cli-$$; mkdir -p $O
F1=packages/ai/src/providers/cloudflare-workers-ai.models.ts
F2=packages/coding-agent/src/core/extensions/virtual-modules.ts
python3 - "$F1" "$F2" <<'PY'
import sys, re
a, b = sys.argv[1], sys.argv[2]
s = open(a).read()
s = s.replace('ChatModelCatalog<typeof values, "cloudflare-workers-ai"> =\n\tflattenChatModelCatalog("cloudflare-workers-ai", values);', 'Record<string, never> = {};')
open(a, 'w').write(s)
s = open(b).read()
s = re.sub(r': bundled[A-Za-z]+,', ': {} as unknown,', s)
open(b, 'w').write(s)
PY
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json .
env ${ENVS:-} TSN_NO_TYPECHECK=1 TSN_OUT=$O/out.c $TSN build tsconfig.tsn-cli.json > $O/build.log 2>&1; echo "tsn build exit=$?"
grep -a -A2 "^error" $O/build.log | grep -a "^error\|\-\->" | paste - - | cut -c1-260 | sort | uniq -c | head -40
git checkout -- "$F1" "$F2"
[ -n "${BT:-}" ] && grep -a -A${BTN:-60} "^TSN_ERR_BT" $O/build.log | grep -a "tsn::\|TSN_ERR_BT\|at src" | grep -v "std::\|core::" | head -${BTL:-60}
[ -n "${PAT:-}" ] && grep -a "$PAT" $O/build.log | cut -c1-300 | sort | uniq -c | sort -rn | head -${N:-40}
[ -n "${STOP:-}" ] && { rm -rf $O; exit 0; }
if [ -f $O/out.c ]; then
  gcc -O1 -w -fsyntax-only -I$TSN_HOME/rt $O/out.c > $O/cc.log 2>&1; echo "gcc errors: $(grep -ac ' error: ' $O/cc.log)"
  grep -a ' error: ' $O/cc.log | sed 's/^.*error: //' | sed -E "s/‘[^’]*’/‘_’/g" | sort | uniq -c | sort -rn | head -30
  grep -a "In function" $O/cc.log | sed -E 's/.*In function ‘//; s/’.*//; s/[0-9a-f]{6,}/H/g; s/_[0-9]+_/_N_/g' | sed -E 's/^(sl[0-9]+_)?(id|ig|is)_([A-Za-z]+).*/\1\2_\3/' | sort | uniq -c | sort -rn | head -30
  [ -n "${ERRS:-}" ] && grep -a -B1 " error: " $O/cc.log | grep -av "^--" | sed -E "s|/data/home/census/[^ ]*/tsn/||" | cut -c1-330
  [ -n "${GREP:-}" ] && grep -a -B2 -A6 "$GREP" $O/cc.log | cut -c1-400 | head -${N:-60}
fi
rm -rf $O
