#!/bin/bash
# v2-types.sh — type facts (src/types.rs, docs/design-v2-ir.md §3.6), count mode: build programs with TSN_V2_TYPES=count on a
# remote machine, run them, and print what the check points were and saw.
#   tools/v2-types.sh [bench/<name> | x.ts ...]     default: the 15 gate programs (bench/*/main.ts with a main.go)
# Per program: check points, those the solve proved, dead ones, open ones; of the open ones how many ran and how many saw a
# value of another kind. Then every mismatch. The output is compared with Node's (count mode changes nothing).
set -eu
TSN=$(cd "$(dirname "$0")/.." && pwd)
W=$(mktemp -d); trap 'rm -rf $W' EXIT
mkdir -p $W/rt $W/t $W/lib
cp "$TSN/target/release/tsn" $W/tsn; cp -r "$TSN/rt/." $W/rt/; cp -r "$TSN/lib/." $W/lib/
mkdir -p $W/tools && cp "$TSN/tools/v2-libs.sh" $W/tools/
for l in icu net; do [ -n "${V2_LIBS:-}" ] && mkdir -p $W/$l/target/release && cp "$TSN/$l/target/release/libtsn_$l.a" $W/$l/target/release/; done
[ $# -eq 0 ] && set -- $(for d in "$TSN"/bench/*/; do [ -f $d/main.ts ] && [ -f $d/main.go ] && echo bench/$(basename $d); done)
for a in "$@"; do
  case $a in *.ts) f=$a; n=$(basename $a .ts);; *) f=$TSN/$a/main.ts; n=$(basename $a);; esac
  if grep -qE '^(import|export) ' $f; then cp $f $W/t/$n.ts; else { echo "export {};"; cat $f; } > $W/t/$n.ts; fi
done
cat > $W/run.sh <<'SH'
NODE=node; [ -x /data/home/node24/bin/node ] && NODE=/data/home/node24/bin/node
printf "%-16s %7s %7s %7s %7s %7s %9s\n" program points proven dead open ran mismatch
for f in t/*.ts; do
  n=$(basename $f .ts); d=w/$n; mkdir -p $d; cp $f $d/main.ts
  echo '{ "compilerOptions": { "strict": true, "target": "es2022", "module": "es2022", "noEmit": true }, "files": ["main.ts"] }' > $d/tsconfig.json
  if ! (cd $d && TSN_LIB=$PWD/../../lib TSN_V2=1 TSN_V2_TYPES=count TSN_V2_TYPES_STATS=st.txt TSN_OUT=v2.c ../../tsn build tsconfig.json > b.log 2>&1); then echo "$n: build failed"; tail -3 $d/b.log; continue; fi
  gcc -O1 -w -I rt -o $d/v2 $d/v2.c $(bash tools/v2-libs.sh $d/v2.c) -lm > $d/cc.log 2>&1 || { echo "$n: cc failed"; grep error $d/cc.log | head -3; continue; }
  (cd $d; touch ty.txt; $NODE --experimental-strip-types --no-warnings main.ts > exp.txt 2>&1; TSN2_TYPES_OUT=ty.txt ./v2 > out.txt 2>&1)
  c() { grep -c "^$1 " $d/$2; }
  printf "%-16s %7d %7d %7d %7d %7d %9d%s\n" $n $(wc -l < $d/st.txt) $(c proven st.txt) $(c dead st.txt) $(c open st.txt) $(c S ty.txt) $(c M ty.txt) "$(cmp -s $d/out.txt $d/exp.txt || echo '  OUTPUT DIFFERS')"
  grep -h '^M ' $d/ty.txt | sed "s|$PWD/||; s|^|    |" >> mism.txt
  sed "s|^|$n |" $d/st.txt >> all.txt
done
echo "== by kind (points proven dead open)"
awk '{ k = $3; n[k]++; s[k, $2]++ } END { for (k in n) printf "%-8s %6d %6d %6d %6d\n", k, n[k], s[k, "proven"], s[k, "dead"], s[k, "open"] }' all.txt | sort
echo "== mismatches"; cat mism.txt 2>/dev/null
if [ -n "${OPEN:-}" ]; then echo "== open"; grep ' open ' all.txt | sed "s|$PWD/w/||"; fi
true
SH
TSN_RR_NOLOCK=1 TSN_BENCH_MACHINE=${TSN_BENCH_MACHINE:-$(cd "$TSN/tools" && python3 -c 'import ibx, remote_build; ms = ibx.Client().machines(); print(remote_build.home_machine(remote_build.pool_machines(ms), ibx.TSN)["id"])')} bash "$TSN/tools/remote-run.sh" $W "OPEN=${OPEN:-} bash run.sh"
