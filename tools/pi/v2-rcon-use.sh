#!/bin/bash
# v2-rcon-use.sh — which receiver-contract clones / two-body functions pi's e2e cases run (run through tools/remote-pi.sh,
# cwd = pi-mono): pi built with `rcon_count` (every entry counts its specialized / generic runs, printed at exit) and the
# compile-time verdicts (TSN_V2_CONTRACT_TWO_WHY, TSN_V2_RCON_WHY), the 40 e2e cases run (tools/pi/v2-e2e.sh), then
#   why <line>                    every `v2 two:` / rcon verdict line of the build
#   use <name> <specialized> <generic> <cases>   the counts summed over the cases' runs
#   size <symbol> <bytes> <name>  .text bytes of each generic body (r_<id>, cold) and of the receiver-contract entries
# OPTX: more TSN_V2_OPT (e.g. contract_two_budget=0). Output also in /data/home/census/rcon-use.txt.
set -u
D=/data/home/census/rconuse.$$; rm -rf $D; mkdir -p $D; trap 'rm -rf $D' EXIT
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 2
OPTV=rcon_count${OPTX:+,$OPTX}
env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_V2_OPT=$OPTV TSN_V2_CONTRACT_TWO_WHY=1 TSN_V2_RCON_WHY=1 TSN_V2_SPLIT=$D TSN_OUT=$D/main.c $TSN build tsconfig.tsn-cli.json > $D/build.log 2>&1 || { echo "build failed"; tail -5 $D/build.log; exit 2; }
libs=$(grep -qE '^// tsn2-link: icu(seg)?$' $D/main.c && echo "$TSN_HOME/icu/target/release/libtsn_icu.a -Wl,--gc-sections"; grep -q '^// tsn2-link: net$' $D/main.c && echo "$TSN_HOME/net/target/release/libtsn_net.a -lpthread -ldl -Wl,--allow-multiple-definition")
make -s -k -C $D -j16 RT=$TSN_HOME/rt CFLAGS=-O2 LIBS="$(echo $libs)" > $D/make.log 2>&1 || { echo "make failed"; grep -a ' error: ' $D/make.log | head -3; exit 2; }
{
grep -a '^v2 two:\|^v2 rcon\|^rcon' $D/build.log | sed 's/^/why /'
E=$D/e2e; PROG=$D/prog E2E_KEEP=1 E2E_DIR=$E bash $TSN_HOME/tools/pi/v2-e2e.sh > $D/e2e.log 2>&1
grep -a '^e2e:' $D/e2e.log
grep -rah '^rcon .*specialized' $E 2>/dev/null | sed 's/\x1b\[[0-9;]*[a-zA-Z]//g' | awk '{ n=$0; sub(/^rcon /,"",n); sub(/: [0-9]+ specialized.*/,"",n); match($0, /: [0-9]+ specialized, [0-9]+ generic/); s=substr($0,RSTART+2,RLENGTH-2); split(s,a," "); sp[n]+=a[1]; ge[n]+=a[3]; c[n]++ } END { for (n in sp) printf "use %s\t%d\t%d\t%d\n", n, sp[n], ge[n], c[n] }'
nm -S $D/prog | perl -ane 'print "$F[3] ".hex($F[1])."\n" if @F == 4 && $F[2] =~ /[tT]/' > $D/nm.txt
cat $D/*.c | grep -a ' // .*\((generic|receiver contract entry)\)$' -E | perl -ne 'print "$1\t$2\n" if / ([fr]_[0-9a-f]{16})\(.*\/\/ (.*)$/' > $D/defs.txt
perl -e 'open(N, $ARGV[0]); while (<N>) { chomp; my ($n, $s) = split / /; (my $b = $n) =~ s/\..*//; $z{$b} += $s } open(D, $ARGV[1]); while (<D>) { chomp; my ($id, $name) = split /\t/; printf "size %s\t%d\t%s\n", $id, $z{$id} // 0, $name }' $D/nm.txt $D/defs.txt
} | tee /data/home/census/rcon-use.txt
