#!/bin/bash
# add.sh <package>[@version] ... — put npm packages (and their dependencies) into bench/train/node_modules, pruned to what a
# program needs to import them: JavaScript, JSON and the licence (no declarations: the programs are built without type checking); no source maps, minified / UMD copies,
# tests, docs or files over 1 MB. Every package keeps its package.json and its licence files (LICENSE* / LICENCE* / COPYING* /
# NOTICE* / UNLICENSE*), also through --prune; bench/train/licenses.py lists and checks the licences.
# The library's code is never edited. versions.txt lists what is there (name version).
# add.sh --prune <files>: then cut node_modules down to the files the workloads read (see below) before committing.
set -eu
H=$(cd "$(dirname "$0")" && pwd); W=$(mktemp -d); trap 'rm -rf $W' EXIT
if [ "${1:-}" = --prune ]; then   # add.sh --prune <output of USED=1 tools/v2-trainbench.sh runs over bench/train, _fail and _slow>
  # keeps only the files the programs read (the `USED node_modules/...` lines), every package.json and licence of the packages
  # they belong to; a package no program reads goes away (add it again when a workload needs it)
  grep -h '^USED node_modules/' "${@:2}" | sed 's/^USED node_modules\///' | sort -u > $W/used
  [ -s $W/used ] || { echo "no USED lines"; exit 1; }
  awk -F/ '{ print ($1 ~ /^@/) ? $1 "/" $2 : $1 }' $W/used | sort -u > $W/pkgs
  (cd "$H/node_modules" && { cat $W/used; while read p; do [ -d "$p" ] || continue; find "$p" -type f \( -name package.json -o -iname 'LICEN[CS]E*' -o -iname 'COPYING*' -o -iname 'NOTICE*' -o -iname 'UNLICENSE*' \); done < $W/pkgs; } | sort -u | while read f; do [ -f "$f" ] && echo "$f"; done | tar cf $W/keep.tar -T -)
  rm -rf "$H/node_modules"; mkdir "$H/node_modules"; tar xf $W/keep.tar -C "$H/node_modules"
  (cd "$H/node_modules" && for p in */package.json @*/*/package.json; do [ -f "$p" ] && node -e 'const p=require(process.argv[1]); console.log(p.name, p.version)' "$PWD/$p"; done | sort > "$H/versions.txt")
  du -sh --apparent-size "$H/node_modules"; exit 0
fi
# add.sh --nest <parent> <package>[@version] ...: the packages go to node_modules/<parent>/node_modules (npm's layout for a
# dependency whose version differs from the one at the top: e.g. micromatch needs picomatch 2 while the picomatch workload has 4)
DEST=$H/node_modules; NAMED=" $* "
if [ "${1:-}" = --nest ]; then DEST=$H/node_modules/$2/node_modules; [ -d "$H/node_modules/$2" ] || { echo "no $2"; exit 1; }; shift 2; NAMED=" $* "; fi
(cd $W && echo '{"name":"t","version":"1.0.0","private":true}' > package.json && npm install --no-audit --no-fund --ignore-scripts --omit=dev --omit=optional "$@" > npm.log 2>&1) || { tail -5 $W/npm.log; exit 1; }
cd $W/node_modules
find . -name package.json -not -path '*/node_modules/*/node_modules/*' | while read p; do
  d=$(dirname "$p"); case $d in ./.bin*|.) continue;; esac
  [ -f "$d/package.json" ] && node -e 'const p=require(process.argv[1]); if(!p.name||!p.version) process.exit(1)' "$PWD/$p" 2>/dev/null || continue
  n=${d#./}; case $n in */*/*) continue;; esac
  # a package that is already there at another version stays (the workloads were checked with it) unless it is named on the
  # command line; the dependent that needs the other version gets it with --nest
  if [ -f "$DEST/$n/package.json" ]; then have=$(node -e 'console.log(require(process.argv[1]).version)' "$DEST/$n/package.json"); want=$(node -e 'console.log(require(process.argv[1]).version)' "$PWD/$p")
    if [ "$have" != "$want" ]; then case "$NAMED" in *" $n "*|*" $n@"*) ;; *) echo "kept $n $have (this install has $want: add.sh --nest <dependent> $n@$want if a dependent needs it)"; continue;; esac; fi; fi
  rm -rf "$DEST/$n"; mkdir -p "$DEST/$n"
  (cd "$d" && find . \( -name node_modules -o -name test -o -name tests -o -name __tests__ -o -name docs -o -name doc -o -name example -o -name examples -o -name umd -o -name benchmark -o -name bench \) -prune -o -type f \( -name '*.js' -o -name '*.mjs' -o -name '*.cjs' -o -name '*.json' -o -iname 'LICEN[CS]E*' -o -iname 'COPYING*' -o -iname 'NOTICE*' -o -iname 'UNLICENSE*' \) -size -1024k ! -name '*.min.js' ! -name '*.min.mjs' ! -name '*.umd.js' ! -name '*.prod.js' -print | tar cf - -T -) | tar xf - -C "$DEST/$n"
  # the entry files package.json names are kept even when the rules above drop them (dayjs: "main": "dayjs.min.js")
  for f in $(node -e 'const p=require(process.argv[1]); for (const k of ["main","module"]) if (typeof p[k]==="string") console.log(p[k])' "$PWD/$p"); do
    [ -f "$d/$f" ] && [ ! -f "$DEST/$n/$f" ] && { mkdir -p "$(dirname "$DEST/$n/$f")"; cp "$d/$f" "$DEST/$n/$f"
      # and the package.json beside it, which says what module format that directory is (typed-function: lib/umd/package.json)
      [ -f "$(dirname "$d/$f")/package.json" ] && cp "$(dirname "$d/$f")/package.json" "$(dirname "$DEST/$n/$f")/package.json"; }; done
  true
done
# big packages: the copies no import of ours reaches (other module formats, TypeScript sources, locales)
N=$H/node_modules
rm -rf $N/rxjs/src $N/rxjs/dist/esm $N/rxjs/dist/bundles $N/ramda/dist $N/zod/v3 $N/zod/src $N/dayjs/esm $N/lodash-es/fp \
  $N/handlebars/dist/amd $N/handlebars/dist/handlebars*.js $N/luxon/build/amd $N/luxon/build/global $N/luxon/build/cjs-browser $N/luxon/src \
  $N/csv-parse/dist/iife $N/csv-parse/dist/umd $N/remarkable/dist/remarkable.js $N/gl-matrix/gl-matrix.js
[ -d $N/dayjs/locale ] && find $N/dayjs/locale -type f ! -name en.js -delete
(cd "$H/node_modules" && for p in */package.json @*/*/package.json; do [ -f "$p" ] && node -e 'const p=require(process.argv[1]); console.log(p.name, p.version)' "$PWD/$p"; done | sort > "$H/versions.txt")
du -sh "$H/node_modules"
