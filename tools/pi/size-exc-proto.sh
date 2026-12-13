#!/bin/bash
# Run by tools/remote-pi.sh: copy pi's split build (SRC, made by tools/pi/size-sections.sh), rewrite its exception checks
# (tools/pi/size-exc-proto.py MARK) and make it again: the .text the return-value encoding would have (REPORT-v2size §3).
set -u
SRC=${SRC:-/data/home/census/v2size-split}; D=${DIR:-/data/home/census/v2size-exc}; MARK=${MARK:-0}
rm -rf $D; cp -r $SRC $D; rm -f $D/*.o $D/prog $D/prog.debug
python3 $TSN_HOME/tools/pi/size-exc-proto.py $D "$MARK"
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
make -s -k -C $D -j16 RT=$TSN_HOME/rt CFLAGS="-O2" LIBS="$(echo $(libs $D/main.c))" > $D/make.log 2>&1 || { echo "make failed"; grep -a ' error: \|undefined reference' $D/make.log | head; }
size -A $SRC/prog | awk '$1 == ".text" { print "before: .text " $2 }'
size -A $D/prog | awk '$1 == ".text" { print "after:  .text " $2 }'
strip -o $D/s $D/prog; strip -o $D/s0 $SRC/prog; echo "stripped $(stat -c %s $D/s0) -> $(stat -c %s $D/s)"; rm -f $D/s $D/s0
[ -n "${KEEP:-}" ] || rm -rf $D
