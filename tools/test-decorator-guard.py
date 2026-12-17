"""Runtime decorators must be lowered or stop emission, including checked builds."""
from itertools import product
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

top = Path(__file__).resolve().parents[1]
tsn = Path(os.environ["STAGE0"]).resolve()
lib = Path(os.environ.get("TSN_LIB", top / "lib")).resolve() / "node"
graph = top / "compiler/ts/graph.ts"
env = dict(os.environ, TSN_NO_TELEMETRY="1")
for key in ("TSN_MODULE_GRAPH_DIR", "TSN_MODULE_GRAPH_CHECK", "TSN_NO_TYPECHECK", "TSN_OUT"):
    env.pop(key, None)


def run(*args, status=0, data=None, cwd=None, **extra):
    result = subprocess.run(args, cwd=cwd or work, env={**env, **extra}, input=data,
                            capture_output=True, timeout=180)
    assert result.returncode == status, (args, result.returncode, result.stdout, result.stderr)
    return result.stdout + result.stderr


def reject(*args, message=b"TSN2002", **extra):
    output = run(tsn, *args, status=1, **extra)
    assert message in output, (args, output)
    assert not (work / "out.c").exists() and not (work / "app").exists(), args
    return output


with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    env["TSN_CACHE_DIR"] = str(work / "cache")
    (work / "standard.mts").write_text("""const calls: string[] = [];
function record(_fn: Function, ctx: ClassMethodDecoratorContext) {
  ctx.addInitializer(function() { calls.push(String(ctx.name)); });
}
export class Example {
  @record test() { return 10; }
}
console.log(new Example().test(), new Example().test(), calls.join(","));
""")
    (work / "type.mts").write_text("""import type { Example } from "./standard.mts";
// @record in a comment or string has no effect.
const x: Example | null = null;
console.log("@record", x);
""")
    (work / "dynamic.mts").write_text('void import("./standard.mts");\n')
    (work / "import.mts").write_text('import "./standard.mts";\n')
    for verb in ("check", "build", "audit"):
        report = json.loads(reject(verb, "--format", "json", "standard.mts"))
        [error] = report["diagnostics"]
        assert error["code"] == "TSN2002" and error["file"] == "standard.mts", error
        assert (error["line"], error["col"]) == (6, 3) and error["end"] == {"line": 6, "col": 10}, error
    for verb in ("build", "audit"):
        report = reject(verb, "--color", "never", "standard.mts").decode()
        assert "standard.mts:6:3" in report and "⟦" not in report, report
    for backend in ("forge", "c"):
        reject("build", "--backend", backend, "standard.mts", "-o", "app")
    reject("run", "--no-cache", "standard.mts")
    reject("build", "import.mts")
    reject("build", "dynamic.mts", TSN_NO_TYPECHECK="1")
    (work / "unchecked.json").write_text('{"compilerOptions":{"noCheck":true},"files":["standard.mts"]}')
    reject("build", "unchecked.json")
    # Dependencies may not be in the set scanned by the project checker.
    dep = work / "node_modules/decorated"
    dep.mkdir(parents=True)
    (dep / "package.json").write_text('{"name":"decorated","type":"module","exports":"./index.ts"}')
    (dep / "index.ts").write_bytes((work / "standard.mts").read_bytes())
    (work / "npm.mts").write_text('import { Example } from "decorated"; new Example();\n')
    reject("build", "npm.mts", TSN_NO_TYPECHECK="1")
    previous = work / "existing"
    previous.write_bytes(b"untouched")
    reject("build", "standard.mts", "-o", previous)
    assert previous.read_bytes() == b"untouched"
    print("PASS decorator rejection in check/build/audit/run, imports, and unchecked builds", flush=True)

    helper = work / "graph"
    run(tsn, "build", "--no-cache", graph, "-o", helper, cwd=top)
    # Check the real consumers, including the loop that combines file decisions.
    clean = dict(path=str(work / "type.mts"), esmSyntax=True, sites=[], runtime=True, decorated=False)
    for program in (["node", graph], [helper]):
        for runtime, decorated in product((False, True), repeat=2):
            row = dict(clean, path=str(work / "standard.mts"), runtime=runtime, decorated=decorated)
            bad = runtime and decorated
            out = run(*program, "--check-v2", lib, data=json.dumps(dict(files=[clean, row], deps=[[1], []])).encode(), status=int(bad))
            assert out == (b"" if bad else b"TSN-GRAPH/2 0\nTSN-SCC/1 0 1\n"), out
        for key in ("runtime", "decorated"):
            for value in (None, 0, "true"):
                row = clean.copy()
                if value is None:
                    del row[key]
                else:
                    row[key] = value
                assert not run(*program, "--check-v2", lib, data=json.dumps(dict(files=[row], deps=[[]])).encode(), status=2)
    print("PASS native and Node helper decisions and malformed facts", flush=True)

    # Disagree deliberately in each direction and observe the native exit status.
    wrapper = work / "wrapper"
    wrapper.write_text(f"#!{sys.executable}\n" + """
import json, subprocess, sys
from pathlib import Path
base = Path(__file__).parent
request = json.load(sys.stdin)
files = request["files"]
mode = (base / "mode").read_text()
[example] = [f for f in files if Path(f["path"]).name == "standard.mts"]
assert example["decorated"] and example["runtime"] == (mode != "force")
if mode == "force":
    example["runtime"] = True
if mode == "erase":
    example["decorated"] = False
p = subprocess.run([base / "graph", *sys.argv[1:]], input=json.dumps(request).encode())
(base / "status").write_text(str(p.returncode))
sys.exit(p.returncode)
""")
    wrapper.chmod(0o700)
    env["TSN_MODULE_GRAPH_CHECK"] = str(helper)
    assert run(tsn, "run", "type.mts").startswith(b"@record null\n")
    env["TSN_MODULE_GRAPH_CHECK"] = str(wrapper)
    for mode, code in (("normal", "1"), ("erase", "0"), ("force", "1")):
        (work / "mode").write_text(mode)
        if mode == "force":
            reject("run", "type.mts", message=b"module graph cross-check")
        else:
            reject("build", "standard.mts", "-o", "app")
        assert (work / "status").read_text() == code, mode
        (work / "status").unlink()
    print("PASS type-only import, native veto, and independent Rust veto", flush=True)

    env["TSN_MODULE_GRAPH_CHECK"] = str(helper)
    run(env.get("TSC", "tsc"), "--target", "es2022", "--module", "nodenext", "--skipLibCheck",
        "--strict", "--outDir", "emitted", "standard.mts")
    expected = run("node", "emitted/standard.mjs")
    assert expected == b"10 10 test,test\n", expected
    run(tsn, "build", "emitted/standard.mjs", "-o", "app")
    assert run(work / "app") == expected
    print("PASS both initializers after TypeScript lowering")
