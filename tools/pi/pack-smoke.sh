#!/bin/bash
# A small split program with PACK (rt/tsn2_pack.h): Error.stack positions, an uncaught error's report and
# Function.prototype.toString must be the same as without PACK (TSN_V2_PACK=0). Run by tools/remote-pi.sh (cwd = pi-mono).
set -u
W=${DIR:-/data/home/census/v2size-packsmoke}; rm -rf $W; mkdir -p $W/src
cat > $W/src/main.ts <<'TS'
function inner(x: number): number {
  if (x > 2) throw new Error("boom " + x);
  return x;
}
function outer(n: number): number { let s = 0; for (let i = 0; i < n; i++) s += inner(i); return s; }
try { outer(5); } catch (e) { console.log((e as Error).stack); }
console.log(inner.toString());
console.log(String(outer).length);
const o: any = {};
setTimeout(() => { o.missing.call(); }, 0);
TS
for v in 1 0; do
  D=$W/b$v; mkdir -p $D
  env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_PACK=$v TSN_V2_SPLIT=$D TSN_V2_CACHE=$D.cache TSN_OUT=$D/main.c $TSN build $W/src/main.ts > $D/build.log 2>&1 || { echo "build $v failed"; tail -3 $D/build.log; exit 1; }
  TSN2_PACK_MIN=0 make -s -C $D -j8 RT=$TSN_HOME/rt CFLAGS=-O1 > $D/make.log 2>&1 || { echo "make $v failed"; tail -5 $D/make.log; exit 1; }
  (cd $D && ./prog > out.txt 2> err.txt; echo "rc $?" >> out.txt)
  echo "== PACK=$v: $(grep -a 'pack' $D/make.log | tr '\n' ' ') size $(wc -c < $D/prog); sections: $(readelf -SW $D/prog | grep -oE 'tsn2_(ptab|fns|src|pack) +[A-Z]+' | tr -s ' ' | tr '\n' ',')"
done
cat $W/b1/out.txt $W/b1/err.txt
if cmp -s $W/b1/out.txt $W/b0/out.txt && cmp -s $W/b1/err.txt $W/b0/err.txt; then echo "pack smoke: SAME"; else echo "pack smoke: DIFF"; diff $W/b0/out.txt $W/b1/out.txt; diff $W/b0/err.txt $W/b1/err.txt; fi
