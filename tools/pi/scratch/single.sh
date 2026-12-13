pkill -f "tsn build tsconfig.tsn-cli.json --units /data/home/census/pim2-out/u"; sleep 2
O=/data/home/census/pim2-out; mkdir -p $O; cp /data/home/census/m2g-diag3/out.c $O/out.c || exit 1
SINGLE=1 SKIPGEN=1 OPT=-O0 bash $TSN_HOME/tools/pi/cli-build.sh
