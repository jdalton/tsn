#!/bin/bash
# Run arbitrary commands in the object directory on the remote machine (view assembly, compile one variant, etc.): bench/evidence/remote.sh <object> '<command>'
# The commands are written into cmd.sh and then run ($RT, $PWD expand on the remote).
set -eu
OBJ=$1; CMD=$2
. "$(dirname "$0")/pack.sh" "$OBJ"
{ echo 'cd obj && export RT=$PWD/../rt GOCACHE=$PWD/../.gocache CGO_ENABLED=0 GOFLAGS='; echo "$CMD"; } > $W/cmd.sh
$TSN/tools/remote-run.sh $W "bash cmd.sh"
rm -rf $W
