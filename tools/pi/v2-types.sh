#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): pi built with type facts (src/types.rs, docs/design-v2-ir.md §3.6), its size,
# and end to end (tools/pi/v2-e2e.sh):
#   tools/remote-pi.sh -c 'MODES="off count on" bash $TSN_HOME/tools/pi/v2-types.sh'
# MODES: TSN_V2_TYPES values (default "off on"); KINDS: TSN_V2_TYPES_KINDS; V2_OPT: TSN_V2_OPT; OPT (default -O2); E2E=0: only build;
# CASES: e2e's subset; CPU=<runs>: at the end the programs' CPU time, taking turns. Everything is in /data/home/census/v2ty.<pid>, removed at the end; of a mode only the program and the logs
# are kept while the others are built.
set -u
JOBS=${JOBS:-16}; OPT=${OPT:--O2}; KINDS=${KINDS:-}
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
R=/data/home/census/v2ty.$$; mkdir $R || exit 91; trap 'rm -rf "$R"' EXIT
clean() { find $S -maxdepth 1 -type f \( -name '*.c' -o -name '*.o' -o -name '*.h' -o -name '*.s' \) -delete; }   # (1.4 GB a mode)
for m in ${MODES:-off on}; do
  [ -n "${S:-}" ] && clean
  S=$R/$m${KINDS:+-${KINDS//,/_}}; mkdir -p $S; rm -f $S/st.txt $S/ty.txt $S/g.txt; touch $S/ty.txt
  env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_OPT=${V2_OPT:-} TSN_V2_TYPES=$m TSN_V2_TYPES_KINDS=$KINDS TSN_V2_TYPES_STATS=$S/st.txt \
    TSN_V2_SPLIT=$S TSN_V2_STATS=guards TSN_V2_GUARDS_OUT=$S/g.txt TSN_OUT=$S/main.c /usr/bin/time -f "%e s, %M KB" -o $S/time.txt $TSN build tsconfig.tsn-cli.json > $S/build.log 2>&1 \
    || { echo "$m: build failed"; tail -5 $S/build.log; continue; }
  make -s -k -C $S -j$JOBS RT=$TSN_HOME/rt CFLAGS="$OPT" LIBS="$(echo $(libs $S/main.c))" > $S/make.log 2>&1 || { echo "$m: make failed"; grep -a ' error: \|undefined reference' $S/make.log | head -5; continue; }
  echo "== $m${KINDS:+ ($KINDS)}: tsn build $(tail -1 $S/time.txt); .text $(size -A $S/prog | awk '$1 == ".text" { print $2 }') bytes, $OPT; $(cat $S/*.c | wc -c) bytes of C"
  grep -a '^v2 types: \|budget exceeded' $S/build.log | head -20
  if [ -s $S/st.txt ]; then echo "check points (status kind number):"; awk '{ n[$1 " " $2]++; t[$1]++ } END { for (k in n) print "  " k, n[k]; for (k in t) print "  " k, "total", t[k] }' $S/st.txt | sort; fi
 grep -aE '^Top roots|top|generic' $S/g.txt | head -12 | cut -c1-200
  [ "${E2E:-1}" = 0 ] && continue
  PROG=$S/prog TSN2_TYPES_OUT=$S/ty.txt bash $TSN_HOME/tools/pi/v2-e2e.sh > $S/e2e.log 2>&1
  tail -1 $S/e2e.log; grep -a '^DIFF' $S/e2e.log | head -40
  if [ $m = count ] || [ $m = report ]; then
    echo "ran (points): $(grep '^S ' $S/ty.txt | sort -u | wc -l)"; echo "mismatches:"; grep '^M ' $S/ty.txt | sort | uniq -c | sed "s|$PWD/||"
  fi
done

clean
# CPU time (user + system) of --version and of one print-mode round with the fake server
[ -n "${CPU:-}" ] || exit 0
O=$R/cpu; mkdir -p $O/agent $O/work; PORT=18447
cat > $O/agent/models.json <<JSON
{ "providers": { "fake": { "baseUrl": "http://127.0.0.1:$PORT/v1", "api": "openai-completions", "apiKey": "fake-key",
  "models": [ { "id": "fake-1", "name": "Fake 1", "contextWindow": 8192, "maxTokens": 1024 } ] } } }
JSON
FAKE_TOOL= FAKE_LOG=$O/req node $TSN_HOME/tools/pi/fake-openai.mjs $PORT > $O/fake.out 2>&1 & FP=$!
for i in $(seq 50); do grep -q "fake openai" $O/fake.out && break; sleep 0.1; done
cat > $O/cpu.py <<'PY'
import os, statistics, subprocess, sys
runs, o, modes = int(sys.argv[1]), sys.argv[2], sys.argv[3:]
env = dict(PATH=os.environ["PATH"], HOME=o + "/home", TERM="dumb", PI_CODING_AGENT_DIR=o + "/agent")
def cpu(args):
    p = subprocess.Popen(args, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, cwd=o + "/work", env=env)
    _, st, ru = os.wait4(p.pid, 0)
    return ru.ru_utime, ru.ru_stime, st
for name, args in (("--version", ["--version"]), ("print", ["--provider", "fake", "--model", "fake-1", "--no-session", "-p", "Say hello"])):
    t = {m: [] for m in modes}
    for r in range(runs + 1):
        for m in modes:
            x = cpu(["%s/%s/prog" % (os.path.dirname(o), m)] + args)
            if r: t[m].append(x)
    for m in modes:
        print("cpu %-10s %-8s user median %.4f min %.4f s; user+sys median %.4f s; failed %d of %d" % (name, m, statistics.median(x[0] for x in t[m]), min(x[0] for x in t[m]), statistics.median(x[0] + x[1] for x in t[m]), sum(x[2] != 0 for x in t[m]), runs))
PY
if [ -n "${RECV:-}" ]; then (cd $O/work && env -i PATH=$PATH HOME=$O/home TERM=dumb PI_CODING_AGENT_DIR=$O/agent TSN2_TYPES_OUT=$O/recv.txt $R/stat/prog --provider fake --model fake-1 --no-session -p "Say hello" < /dev/null); cat $O/recv.txt; kill $FP; exit; fi
python3 -I $O/cpu.py $CPU $O ${CPU_MODES:-$MODES}; kill $FP
