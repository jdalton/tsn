#!/bin/bash
# Run by tools/remote-pi.sh after tools/pi/cli-build.sh (or cli-stubbed.sh): the gcc errors of the last cli.ts build, one per line,
# prefixed with the enclosing C function.
O=/data/home/census/pim2-out
echo "errors: $(grep -c ' error: ' $O/cc.log)"
awk '/In function/{fn=$0} / error: /{print fn " ||| " $0}' $O/cc.log | sed -E 's|/data/home/census/[^ ]*/tsn/||g; s|/data/home/census/pim2-out/||g' | cut -c1-330
