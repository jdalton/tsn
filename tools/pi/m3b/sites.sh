# F=<file in tools/pi/m3b> [Q=1: stringify.ts:14 bypass as tools/pi/scratch/sdk.sh]: build it inside the pi checkout
# (TSN_NO_TYPECHECK), print build errors and the runtime-unsupported sites (tools/pi/m3b/sites.py); RUN=1 also runs it
# against the fake server and under Node.
O=/data/home/census/m3b-sites-$$; mkdir -p $O
cp $TSN_HOME/tools/pi/m3b/$F packages/ai/src/__m3b.ts
QS=$TSN_HOME/lib/npm/_src/openai/internal/qs/stringify.ts
if [ -n "${Q:-}" ] && grep -q '^  repeat: String,' $QS; then cp $QS $O/stringify.bak; sed -i '14s/  repeat: String,/  repeat: (prefix: PropertyKey) => String(prefix),/' $QS; fi
printf '{ "extends": "./tsconfig.json", "files": ["packages/ai/src/__m3b.ts"], "include": [] }\n' > tsconfig.m3b.json
start=$(date +%s)
TSN_NO_TYPECHECK=1 TSN_OUT=$O/out.c $TSN build tsconfig.m3b.json > $O/build.log 2>&1; echo "build=$? $(( $(date +%s) - start ))s"
grep -av '^生成\|^ *at \|^$' $O/build.log | cut -c1-300 | head -30
[ -f $O/out.c ] && python3 $TSN_HOME/tools/pi/m3b/sites.py $O/out.c | grep -a "${GREP:-.}" | head -80
if [ -n "${RUN:-}" ] && [ -f $O/out.c ]; then
  node $TSN_HOME/tools/pi/fake-openai.mjs 18432 > $O/fake.out 2>&1 & FP=$!; trap "kill $FP 2>/dev/null" EXIT
  for i in $(seq 1 50); do grep -q "fake openai" $O/fake.out 2>/dev/null && break; sleep 0.1; done
  echo "--- node"; (cd packages/ai && timeout 30 node --experimental-strip-types --no-warnings src/__m3b.ts 2>&1 | head -20)
  gcc -O1 -w -I$TSN_HOME/rt $O/out.c -o $O/prog $($TSN_HOME/tools/rt-libs.sh $O/out.c) -lm -DTSN_USE_ZLIB -lz 2>&1 | grep error | head -5
  echo "--- tsn"; timeout 30 $O/prog 2>&1 | head -20; echo "tsn exit=${PIPESTATUS[0]}"
fi
[ -f $O/stringify.bak ] && cp $O/stringify.bak $QS
rm -f packages/ai/src/__m3b.ts tsconfig.m3b.json; rm -rf $O
