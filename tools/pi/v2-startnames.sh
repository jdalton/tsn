#!/bin/bash
# Run by tools/remote-pi.sh after tools/pi/v2-footprint.sh (its split build in DIR): the names pi's runtime interns at a
# `--version` start, for rt/tsn2_startnames.txt (src/emit_c_rtnames.rs; REPORT-v2pi §41). rt.o is rebuilt with
# -DTSN2_INTERN_LOG and prog relinked (the other objects as they are), then both are put back. Prints the names between __NAMES__ and __END__.
set -u
D=${DIR:-/data/home/census/v2fp-split}; cd $D || exit 1
libs() {
  grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"
  grep -q '^// tsn2-link: net$' "$1" && { echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl"; grep -qE '^// tsn2-link: icu(seg)?$' "$1" && echo "-Wl,--allow-multiple-definition"; }
  true
}
DEFS=$(make -s -p -n -q rt.o RT=$TSN_HOME/rt 2>/dev/null | grep -m1 '^DEFS = ' | sed 's/^DEFS = //')
mv rt.o rt.o.keep; cp -p prog prog.keep
restore() { mv -f rt.o.keep rt.o; mv -f prog.keep prog; }
make -s rt.o RT=$TSN_HOME/rt CFLAGS=-O1 DEFS="$DEFS -DTSN2_INTERN_LOG" > sn.log 2>&1 &&
  make -s prog RT=$TSN_HOME/rt CFLAGS=-O1 LIBS="$(echo $(libs main.c))" $(ls *.o | grep -vx rt.o | sed 's/^/-o /') >> sn.log 2>&1 || { restore; echo "build failed"; tail -5 sn.log; exit 1; }
mkdir -p $D/snhome
echo __NAMES__
HOME=$D/snhome PI_OFFLINE=1 ./prog --version 2>&1 < /dev/null | sed -n 's/^__INTERN__//p' | LC_ALL=C sort -u
echo __END__
restore
