# F=<file in tools/pi/m3b> ENVS="K=V …" PAT=<grep pattern>: build it in the pi checkout with extra env vars, grep the build log.
O=/data/home/census/m3b-dbg-$$; mkdir -p $O
QS=$TSN_HOME/lib/npm/_src/openai/internal/qs/stringify.ts
if grep -q '^  repeat: String,' $QS; then cp $QS $O/stringify.bak; sed -i '14s/  repeat: String,/  repeat: (prefix: PropertyKey) => String(prefix),/' $QS; fi
cp $TSN_HOME/tools/pi/m3b/$F packages/ai/src/__m3b.ts
printf '{ "extends": "./tsconfig.json", "files": ["packages/ai/src/__m3b.ts"], "include": [] }\n' > tsconfig.m3b.json
env $ENVS TSN_NO_TYPECHECK=1 TSN_OUT=$O/out.c $TSN build tsconfig.m3b.json > $O/build.log 2>&1; echo "build=$?"
grep -a "$PAT" $O/build.log | sort | uniq -c | sort -rn | cut -c1-400 | head -${N:-30}
[ -n "${CPAT:-}" ] && grep -a "$CPAT" $O/out.c | cut -c1-300 | head -${CN:-20}
[ -f $O/stringify.bak ] && cp $O/stringify.bak $QS
rm -f packages/ai/src/__m3b.ts tsconfig.m3b.json; rm -rf $O
