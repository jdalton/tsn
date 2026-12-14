#!/usr/bin/env bash
# Run with a Forge-enabled tsn, or pass a stage driver as the command.
# Use the real frontend but label the link outputs to detect backend mixups.
set -euo pipefail
if [[ $# == 0 ]]; then set -- tsn; fi
driver=("$@")
root=$(cd "$(dirname "$0")/.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
export TSN_NO_TELEMETRY=1 TSN_HOME="$work/home" TSN_LIB="$root/lib"
mkdir -p "$TSN_HOME/tools/forge"
ln -s "$root/rt" "$TSN_HOME/rt"
ln -s "$root/lib" "$TSN_HOME/lib"
echo 'const answer = 42;' > "$work/entry.ts"

# Toggle failures outside the key. Editing a tool or changing a TSN_ setting
# between invocations would invalidate the very cache hit we want to detect.
cat > "$TSN_HOME/tools/forge/build-rt.sh" <<'SH'
[[ ! -e "$TSN_HOME/archive" ]] || exit 1
echo "$TSN_HOME/stub.a"
SH
cat > "$TSN_HOME/tools/forge/forge-cc.sh" <<'SH'
[[ $1 != --glue ]] || exit 0
[[ ! -e "$TSN_HOME/link" && -s $2 ]] || exit 1
echo forge > "$3"
SH
echo 'echo c > "$2"' > "$TSN_HOME/tools/v2-rtpgo-cc.sh"

build() {
    rm -f "$work/app"
    "${driver[@]}" build -v "$@" "$work/entry.ts" -o "$work/app" 2>"$work/log"
}
trap 'cat "$work/log" >&2' ERR
for failure in archive link; do
    export TSN_CACHE_DIR="$work/$failure"
    touch "$TSN_HOME/$failure"
    build
    grep -qx c "$work/app"
    if build --backend forge; then
        echo "Explicit Forge accepted a fallback after $failure failure" >&2
        exit 1
    fi
    grep -q 'tsn:' "$work/log"
    build --backend c
    grep -q 'up to date' "$work/log"
    grep -qx c "$work/app"
    rm "$TSN_HOME/$failure"
    build
    grep -qx forge "$work/app"
    build --backend forge
    grep -q 'up to date' "$work/log"
    grep -qx forge "$work/app"
    echo "PASS: $failure fallback uses only the C cache"
done
