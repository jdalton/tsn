#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
export TSN_NO_TELEMETRY=1 TSN_LIB="${TSN_LIB:-$PWD/lib}"
stage0=${STAGE0:-target/release/tsn}
node=${NODE:-node}
[[ $("$node" -v) == v24.* ]] || { echo "Node 24 required" >&2; exit 2; }

mkdir -p target
work=$(mktemp -d "$PWD/target/module-graph.XXXXXX")
trap 'rm -rf "$work"' EXIT
export TSN_CACHE_DIR=${TSN_CACHE_DIR:-$work/cache}
unset TSN_MODULE_GRAPH_DIR
types=${TSN_TYPE_ROOTS:-${TSN_HOME:-$HOME/.tsn}/types/node_modules/@types}
cli=compiler/ts/graph.ts
"${TSC:-tsc}" -p compiler/ts --typeRoots "$types"
"$stage0" build --no-cache "$cli" -o "$work/graph"

compare_graph() {
    local target=$1 dir
    dir=$(mktemp -d "$work/project.XXXXXX")
    TSN_MODULE_GRAPH_DIR="$dir" "$stage0" check "$target"
    "$node" "$cli" "$dir/snapshot.bin" "$TSN_LIB/node" > "$dir/node.ndjson"
    env PATH= "$work/graph" "$dir/snapshot.bin" "$TSN_LIB/node" > "$dir/native.ndjson"
    diff -u "$dir/node.ndjson" "$dir/native.ndjson"
    python3 - "$dir" "$target" <<'PY'
import difflib
import json
from pathlib import Path
import sys

directory, target = map(Path, sys.argv[1:])
def load(name):
    return [json.loads(line) for line in (directory / name).read_text().split("\n") if line]

rust, node = load("rust.ndjson"), load("node.ndjson")
if rust != node:
    print("".join(difflib.unified_diff(
        [json.dumps(edge) + "\n" for edge in rust],
        [json.dumps(edge) + "\n" for edge in node],
        fromfile="Rust", tofile="TypeScript",
    )), file=sys.stderr)
    sys.exit(1)

root = target.resolve().parent
project = [
    (str(Path(source).relative_to(root)), kind, spec, how, dest)
    for source, _, _, kind, spec, how, dest in node
    if Path(source).is_relative_to(root)
]

def has(source, kind, spec, how, dest):
    candidates = [(h, d) for f, k, s, h, d in project if (f, k, s) == (source, kind, spec)]
    assert any(
        h == how and (d == dest if dest is None else d is not None and d.endswith("/" + dest))
        for h, d in candidates
    ), (source, kind, spec, how, dest, candidates)

case = root.name
if case == "mod_06_reexport_barrel":
    # The fixture has type-only declarations using the same specifiers as value declarations.
    assert [(f, k, s, h) for f, k, s, h, _ in project] == [
        ("barrel.ts", "import", "./weight.ts", "checker"),
        ("barrel.ts", "import", "./zone.ts", "checker"),
        ("barrel.ts", "export", "./weight.ts", "checker"),
        ("barrel.ts", "export", "./zone.ts", "checker"),
        ("main.ts", "import", "./barrel.ts", "checker"),
    ]
elif case == "v2_npm_14_ts_reexport_pkg":
    has("main.ts", "dynamic", "./lazy.ts", "checker", "lazy.ts")
    has("lib.ts", "export", "pk", "esm", "node_modules/pk/index.js")
    has("lazy.ts", "export", "./lib.ts", "checker", "lib.ts")
elif case == "cjs_m01_nested_dep":
    has("main.ts", "import", "./pkg/index.js", "esm", "pkg/index.js")
    has("pkg/index.js", "import", "condpkg", "esm", "node_modules/condpkg/esm.js")
    has("pkg/index.js", "import", "dep", "esm", "pkg/node_modules/dep/index.js")
elif case == "v2_npm_03_node_require":
    has("main.ts", "import", "cjs-c", "cjs", "node_modules/cjs-c/lib/main.js")
    has("node_modules/cjs-c/lib/main.js", "require", "node:process", "builtin", "node/process.ts")
elif case == "v2_npm_07_node_dynimport":
    has("main.ts", "dynamic", "dynpkg", "esm", "node_modules/dynpkg/index.js")
    has("main.ts", "dynamic", "dyncjs", "cjs", "node_modules/dyncjs/index.js")
    has("main.ts", "dynamic", "node:does-not-exist", "unknown-builtin", None)
elif case == "v2_npm_15_require_esm":
    requests = [edge for edge in node if edge[0].endswith("/cj/index.js") and edge[3:6] == ["require", "es", "esm"]]
    assert len(requests) == 2 and requests[0][1] != requests[1][1]
elif case == "v2_npm_hash_and_node_addon":
    has("main.ts", "import", "#migration", "esm", "migration.noop.ts")
    has("main.ts", "import", "#finder", "esm", "finder.node.ts")
    has("node_modules/native-wrapper/index.js", "require", "./stub.node", "native-addon", "native-wrapper/stub.node")
elif case == "v2_npm_05_json":
    has("main.ts", "import", "./data/models.json", "json", "data/models.json")
elif case == "v2_npm_text_assets":
    has("main.ts", "import", "./custom.tpl", "text", "custom.tpl")
    has("reexport.ts", "export", "./prompt.txt", "text", "prompt.txt")
elif case == "v2_npm_11_dynimport_missing":
    has("main.ts", "dynamic", "./missing.js", "unresolved", None)
print(f"PASS {target} ({len(project)} project edges, {len(node)} total, Rust = Node = native)")
PY
}

for project in tests/cases-multi/{mod_06_reexport_barrel,cjs_m01_nested_dep} \
    tests/v2/{v2_npm_14_ts_reexport_pkg,v2_npm_03_node_require,v2_npm_07_node_dynimport,v2_npm_15_require_esm,v2_npm_hash_and_node_addon,v2_npm_05_json,v2_npm_11_dynimport_missing}; do
    compare_graph "$project/main.ts"
done
compare_graph tests/v2/v2_npm_text_assets/tsconfig.json
for target in "$@"; do compare_graph "$target"; done
