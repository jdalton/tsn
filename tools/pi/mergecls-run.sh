#!/bin/bash
# Run by tools/remote-pi.sh (cwd = pi-mono): tools/pi/carry-run.sh plus the merge-class lines of codegen/mergecls.rs
# (docs/REPORT-mergecls.md). BUILD_ENV as carry-run.sh, e.g. BUILD_ENV='TSN_TWOSTAGE_MERGE=check TSN_TWOSTAGE_MERGE_TRACE=1'.
set -u
bash $TSN_HOME/tools/pi/carry-run.sh
echo "== mergecls"
zcat /data/home/census/carry-keep/${KEEP:-last}.log.gz | grep -a '^\[mergecls\]' | cut -c1-600 | sed 's/^/M /'
