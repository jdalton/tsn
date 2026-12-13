# T=<dir under tools/pi/m3c/t> (main.ts + other files): build with tsn, run under Node and the binary, show both outputs and a diff.
D=/data/home/census/m3c-case-$$; rm -rf $D; cp -r $TSN_HOME/tools/pi/m3c/t/$T $D; cd $D
[ -f tsconfig.json ] || printf '{ "compilerOptions": { "strict": true, "target": "es2022", "module": "esnext", "allowImportingTsExtensions": true, "noEmit": true }, "files": ["main.ts"] }\n' > tsconfig.json
node --experimental-strip-types --no-warnings main.ts > node.txt 2>&1
TSN_OUT=out.c $TSN build tsconfig.json > build.log 2>&1; echo "build=$?"; [ -n "${BPAT:-}" ] && grep -a "$BPAT" build.log | sort | uniq -c | head -30; grep -v "^生成\|^tsn: wrote \|${BPAT:-^\$\$}" build.log | head -15
if [ -f out.c ]; then
  gcc -O1 -w -I$TSN_HOME/rt out.c -o prog $($TSN_HOME/tools/rt-libs.sh out.c) -lm 2>&1 | grep error | head -5
  timeout 10 ./prog > tsn.txt 2>&1; echo "exit=$?"
  echo "--- node"; head -30 node.txt; echo "--- diff node tsn"; diff node.txt tsn.txt | head -30
  [ -n "${SHOWC:-}" ] && grep -n "$SHOWC" out.c | head -40
  [ -n "${ENCF:-}" ] && grep -n -A12 "^static void tsn_enc_[0-9a-f]*(TsnJsonW \*w, void \*p) {" out.c | cut -c1-300 | head -40
fi
cd /; rm -rf $D
