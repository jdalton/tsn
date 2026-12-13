# T=<dir under tools/pi/m3c/t> holding a cases-npm program (main.ts, expect.txt): build it inside pi-mono/packages/ai (its node_modules
# resolve openai), whole-program gcc, run, diff with expect.txt. ENVS: extra build env; CPAT: grep the generated C; BPAT: grep build.log.
D=/data/home/pi-mono/packages/ai/.m3c-$$; rm -rf $D; mkdir -p $D; cp $TSN_HOME/tools/pi/m3c/t/$T/* $D/; cd $D
[ -f expect.txt ] || node --experimental-strip-types --no-warnings main.ts > expect.txt 2>&1
echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "nodenext", "allowImportingTsExtensions": true, "noEmit": true, "types": ["node"] }, "files": ["main.ts"] }' > tsconfig.json
env TSN_STRICT_UNSUPPORTED=0 ${ENVS:-} TSN_OUT=out.c $TSN build tsconfig.json > build.log 2>&1; echo "build=$?"
grep -v "^生成\|^tsn: wrote " build.log | grep -v "^TRACE" | head -${BL:-15}; [ -n "${BPAT:-}" ] && grep -a "$BPAT" build.log | head -30
if [ -f out.c ]; then
  gcc -O1 -w -ffp-contract=off -I$TSN_HOME/rt out.c -o prog $($TSN_HOME/tools/rt-libs.sh out.c) -lm 2>&1 | grep -A3 "error" | head -${CL:-20}
  timeout 10 ./prog > tsn.txt 2> err.txt; echo "exit=$?"; head -5 err.txt
  echo "--- diff expect tsn"; diff expect.txt tsn.txt | head -${DL:-30}
  [ -n "${CPAT:-}" ] && grep -n ${CTX:+-B12} ${CA:+-A$CA} "$CPAT" out.c | cut -c1-${CW:-600} | head -${CH:-40}
fi
[ -n "${KEEP:-}" ] && mkdir -p /data/home/m3c-keep && cp out.c /data/home/m3c-keep/$T.c
cd /; rm -rf $D
