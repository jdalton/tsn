O=/data/home/census/m2g-diag3; rm -rf $O; mkdir -p $O
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json .
env TSN_DEBUG_RETRY=1 TSN_DEBUG_OSTRUCT=1 TSN_NO_TYPECHECK=1 TSN_OUT=$O/out.c timeout 3600 /usr/bin/time -f "tsn build: %e s, %M KB" $TSN build tsconfig.tsn-cli.json > $O/build.log 2>&1 &
P=$!; n=0
while kill -0 $P 2>/dev/null; do sleep 30; m=$(grep -ac "^\[retry\]" $O/build.log); if [ $m -gt $n ]; then echo "-- $(date -u +%T) passes-so-far"; grep -a "^\[retry\]\|^\[ostruct\] fallback" $O/build.log | tail -n +$((n+1)) | cut -c1-160; n=$m; fi; done
wait $P; echo "exit=$?"; grep -av "^ *[0-9]* |" $O/build.log | grep -v "^\[retry\]" | cut -c1-300 | tail -20
