#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): build packages/coding-agent/src/cli.ts with v2 in collect-all mode
# (TSN_V2=1 TSN_V2_COLLECT=1, docs/design-v2-ir.md §9.1) and print the site tallies, split by where the site is:
# node_modules declaration files (must be 0: v2 never lowers a .d.ts, docs/REPORT-v2npm.md), node_modules JavaScript,
# the rest. The whole log is left in /data/home/census/v2-collect.log.
#   tools/remote-pi.sh tools/pi/v2-collect.sh
set -u
L=/data/home/census/v2-collect.log
cp $TSN_HOME/tools/pi/tsconfig.tsn-cli.json . || exit 1
env TSN_V2=1 TSN_V2_COLLECT=1 TSN_NO_TYPECHECK=1 TSN_LIB=$TSN_HOME/lib TSN_OUT=/tmp/v2-collect.c /usr/bin/time -f "tsn build: %e s, %M KB" $TSN build tsconfig.tsn-cli.json > $L 2>&1
echo "exit=$? $(grep -a '^tsn build: ' $L)"
sites=$(grep -aE '^[^ ]+:[0-9]+:[0-9]+: v2: ' $L | sed 's/^error TSN2V2: //')
echo "sites: $(echo "$sites" | grep -c .)"
echo "in node_modules .d.ts: $(echo "$sites" | grep -E '/node_modules/[^:]*\.d\.[cm]?ts:' | grep -c .)"
echo "in node_modules JavaScript: $(echo "$sites" | grep -E '/node_modules/[^:]*\.[cm]?js:' | grep -c .)"
echo "== node_modules .d.ts sites by package"
echo "$sites" | grep -E '/node_modules/[^:]*\.d\.[cm]?ts:' | sed -E 's|.*/node_modules/((@[^/]+/)?[^/]+)/.*|\1|' | sort | uniq -c | sort -rn | head -30
echo "== node_modules JavaScript sites by reason"
echo "$sites" | grep -E '/node_modules/[^:]*\.[cm]?js:' | sed -E 's/^[^ ]+: v2: //; s/ — .*//' | sort | uniq -c | sort -rn | head -40
echo "== other sites (outside node_modules) by reason"
echo "$sites" | grep -vE '/node_modules/' | sed -E 's/^[^ ]+: v2: //; s/ — .*//' | sort | uniq -c | sort -rn | head -40
echo "== missing built-in members (src/gaps.rs; not refusals): count, name, first site"
sed -n '/missing built-in members (collect mode/,/^$/p' $L
echo "== unsupported stubs the program reads (src/gaps_stub.rs): count, always/if, member, stub text, first site"
sed -n '/unsupported stubs in lib (collect mode/,/^$/p' $L
echo "== other lines (not sites, not the members tables)"
sed '/missing built-in members (collect mode/,/^$/d; /unsupported stubs in lib (collect mode/,/^$/d' $L | grep -avE '^[^ ]+:[0-9]+:[0-9]+: v2: ' | head -20
