#!/bin/bash
# v2-arrcb-size.sh — pi's .text for several build settings (run by tools/remote-pi.sh, cwd = pi-mono): each argument is one
# setting, `name:ENV=V,ENV2=V2` (slashes separate the variables); split build, make -O2 from scratch, `size` of the program,
# and the number of guarded array-method copies (TSN_V2_STATS=inline, "(guarded)"). JOBS (make -j, default 16).
set -u
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 90
JOBS=${JOBS:-16}
for spec in "$@"; do
  name=${spec%%:*}; envs=${spec#*:}; [ "$envs" = "$spec" ] && envs=
  S=/data/home/census/arrcb-$name; rm -rf $S $S.cache; mkdir -p $S
  env $(echo "$envs" | tr '/' ' ') TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_SPLIT=$S TSN_V2_CACHE=$S.cache TSN_V2_STATS=inline TSN_OUT=$S/main.c $TSN build tsconfig.tsn-cli.json > $S.log 2>&1 || { echo "$name: build failed"; tail -3 $S.log; rm -rf $S $S.cache; continue; }
  g=$(grep -ac '(guarded)' $S.log)
  libs=$(grep -qE '^// tsn2-link: icu(seg)?$' $S/main.c && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"; grep -q '^// tsn2-link: net$' $S/main.c && echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl -Wl,--allow-multiple-definition")
  make -s -k -C $S -j$JOBS RT=$TSN_HOME/rt CFLAGS=-O2 LIBS="$(echo $libs)" > $S.make 2>&1 || { echo "$name: make failed"; grep -a ' error: ' $S.make | head -3; rm -rf $S $S.cache; continue; }
  echo "$name [$envs]: guarded copies $g; $(size $S/prog | tail -1 | awk '{ print ".text " $1 }'); --version $(timeout 30 $S/prog --version 2>&1 | head -1)"
  grep -a '(guarded)' $S.log | sed 's/^v2 inline: //' | sort | uniq -c | sort -rn > $S.guarded
  rm -rf $S $S.cache   # (a split build with its objects is several GB)
done
