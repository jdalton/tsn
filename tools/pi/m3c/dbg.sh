# Like npm.sh, but builds with -g -O0 -fsanitize=address (no gdb on the pool machines): prints the backtrace of a crash. T=<dir under tools/pi/m3c/t>.
D=/data/home/pi-mono/packages/ai/.m3cd-$$; rm -rf $D; mkdir -p $D; cp $TSN_HOME/tools/pi/m3c/t/$T/* $D/; cd $D
echo '{ "compilerOptions": { "strict": true, "target": "esnext", "module": "nodenext", "allowImportingTsExtensions": true, "noEmit": true, "types": ["node"] }, "files": ["main.ts"] }' > tsconfig.json
env TSN_STRICT_UNSUPPORTED=0 ${ENVS:-} TSN_OUT=out.c $TSN build tsconfig.json > build.log 2>&1; echo "build=$?"
gcc -g -O0 -fsanitize=address -fno-omit-frame-pointer -w -ffp-contract=off -I$TSN_HOME/rt out.c -o prog $($TSN_HOME/tools/rt-libs.sh out.c) -lm 2>&1 | grep -A3 "error" | head -20
ASAN_OPTIONS=detect_leaks=0:symbolize=1 timeout 60 ./prog > tsn.txt 2> err.txt; echo "exit=$?"; tail -5 tsn.txt
grep -v "^    #[0-9]* 0x[0-9a-f]* in \(__libc\|_start\)" err.txt | head -${GL:-40}
[ -n "${CPAT:-}" ] && grep -n ${CTX:+-B$CTX} "$CPAT" out.c | cut -c1-400 | head -40
cd /; rm -rf $D
