#!/bin/bash
# v2-size.sh — pi's code size for several build settings (run through tools/remote-pi.sh, cwd = pi-mono): each argument is one
# setting, `name:ENV=V/ENV2=V2` (slashes separate the variables); split build, make -O2 from scratch, then the `.text`
# section (size -A) and the Berkeley text column (code + read-only data) of the program, and the numbers of two-body
# functions (`(receiver contract entry)`) and hinted clones in the C. JOBS (make -j, default 16).
#   tools/remote-pi.sh -c "bash \$TSN_HOME/tools/pi/v2-size.sh 'thr:TSN_V2_OPT=contract_fail=throw,rcon=off' 'def:'"
# Names must be unique among concurrent runs on the machine (the build directory is /data/home/census/size-<name>).
set -u
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
JOBS=${JOBS:-16}
for spec in "$@"; do
  name=${spec%%:*}; envs=${spec#*:}; [ "$envs" = "$spec" ] && envs=
  S=/data/home/census/size-$name; rm -rf $S $S.cache; mkdir -p $S
  env $(echo "$envs" | tr '/' ' ') TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_SPLIT=$S TSN_V2_CACHE=$S.cache TSN_OUT=$S/main.c $TSN build tsconfig.tsn-cli.json > $S.log 2>&1 || { echo "$name: build failed"; tail -3 $S.log; rm -rf $S $S.cache; continue; }
  two=$(cat $S/*.c | grep -c '(receiver contract entry)$'); hinted=$(cat $S/*.c | grep -c '^TSN2_UFN.*(hinted)$')
  libs=$(grep -qE '^// tsn2-link: icu(seg)?$' $S/main.c && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"; grep -q '^// tsn2-link: net$' $S/main.c && echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl -Wl,--allow-multiple-definition")
  make -s -k -C $S -j$JOBS RT=$TSN_HOME/rt CFLAGS=-O2 LIBS="$(echo $libs)" > $S.make 2>&1 || { echo "$name: make failed"; grep -a ' error: ' $S.make | head -3; rm -rf $S $S.cache; continue; }
  echo "$name [$envs]: .text $(size -A $S/prog | awk '$1==".text"{print $2}'); text+rodata $(size $S/prog | tail -1 | awk '{ print $1 }'); two-body $two; hinted $hinted; --version $(timeout 30 $S/prog --version 2>&1 | head -1)"
  rm -rf $S $S.cache $S.log $S.make   # (a split build with its objects is several GB)
done
