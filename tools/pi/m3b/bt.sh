# T=<dir under tools/pi/m3b/t>: build with tsn (ENVS extra env), gcc -g -O0, run under gdb and print the backtrace of the stop.
D=/data/home/census/m3b-bt-$$; rm -rf $D; cp -r $TSN_HOME/tools/pi/m3b/t/$T $D; cd $D
[ -f tsconfig.json ] || printf '{ "compilerOptions": { "strict": true, "target": "es2022", "module": "esnext", "allowImportingTsExtensions": true, "noEmit": true }, "files": ["main.ts"] }\n' > tsconfig.json
env ${ENVS:-} TSN_OUT=out.c $TSN build tsconfig.json > build.log 2>&1; echo "build=$?"; grep -av '^生成\|^tsn: wrote ' build.log | head -10
gcc -g -O0 -w -I$TSN_HOME/rt out.c -o prog $($TSN_HOME/tools/rt-libs.sh out.c) -lm -DTSN_USE_ZLIB -lz 2>&1 | grep error | head -5
[ -n "${CPAT:-}" ] && grep -a -n "$CPAT" out.c | cut -c1-700 | head -${CN:-10}
which gdb >/dev/null || { echo "no gdb"; timeout 20 ./prog 2>&1 | tail -5; exit 0; }
timeout 60 gdb -batch -ex run -ex bt ./prog 2>&1 | grep -a "^#\|tsn:" | cut -c1-300 | head -${N:-30}
cd /; rm -rf $D
