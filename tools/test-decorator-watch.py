#!/usr/bin/env python3
"""Check Rust run --watch across config-only changes, with caching enabled."""
import json
import os
from pathlib import Path
import select
import signal
import subprocess
import tempfile
import time


def check(target):
    with tempfile.TemporaryDirectory(prefix="decorator-watch-") as tmp:
        root = Path(tmp)
        project = root / "project"
        (project / "src").mkdir(parents=True)
        (project / "src/main.ts").write_text("""let calls = 0;
function mark(...args: unknown[]): void { calls++; }
@mark
class Service {}
console.log("WATCH_DECORATOR", calls);
""")

        def configure(legacy):
            config = {"compilerOptions": {"module": "commonjs", "target": "es2021",
                      "strict": True, "noEmit": True, "experimentalDecorators": legacy},
                      "files": ["src/main.ts"]}
            pending = root / "pending.json"
            pending.write_text(json.dumps(config) + "\n")
            pending.replace(project / "tsconfig.json")

        configure(True)
        env = dict(os.environ, TSN_CACHE_DIR=str(root / "cache"), TSN_NO_TELEMETRY="1")
        for key in ("TSN_MODULE_GRAPH_CHECK", "TSN_MODULE_GRAPH_DIR", "TSN_NO_TYPECHECK"):
            env.pop(key, None)
        cmd = [str(Path(env["STAGE0"]).resolve()), "run", "--watch", "-v",
               "--cc-flag", "-ffp-contract=off", target]
        proc = subprocess.Popen(cmd, cwd=project, env=env, start_new_session=True,
                                stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        log = []
        buf = b""

        def line_until(deadline):
            nonlocal buf
            while b"\n" not in buf:
                left = deadline - time.monotonic()
                if left <= 0 or not select.select([proc.stdout], [], [], left)[0]:
                    return None
                block = os.read(proc.stdout.fileno(), 65536)
                if not block:
                    raise AssertionError(f"watch exited early, trailing bytes {buf!r}")
                buf += block
            raw, buf = buf.split(b"\n", 1)
            line = raw.decode(errors="replace").rstrip("\r")
            log.append(line)
            return line

        try:
            for step, legacy in enumerate((True, False, True)):
                if step:
                    configure(legacy)
                changed = step == 0
                ran = diagnosed = False
                deadline = time.monotonic() + 60
                while True:
                    line = line_until(deadline)
                    if line is None:
                        raise AssertionError(f"timeout at step {step}, legacy={legacy}")
                    if line == "[tsn] change detected; rebuilding":
                        changed = True
                    if line.startswith("WATCH_DECORATOR"):
                        if not changed or not legacy or ran or line != "WATCH_DECORATOR 1":
                            raise AssertionError("unexpected binary execution or decorator count")
                        ran = True
                    if "TSN2002" in line:
                        if not changed or legacy:
                            raise AssertionError("unexpected rejection")
                        diagnosed = True
                    if line.startswith("[tsn] exited with ") or line.startswith("[tsn] build failed"):
                        expected = "exited with code 0" if legacy else "build failed"
                        if (line != f"[tsn] {expected}; waiting for changes"
                                or ran != legacy or diagnosed == legacy):
                            raise AssertionError(f"wrong outcome at step {step}")
                        break
                # The failure notice precedes the driver's watch snapshot.
                # Allow two polling periods before restoring the configuration.
                if not legacy and line_until(time.monotonic() + 0.6) is not None:
                    raise AssertionError("unexpected activity after rejection")
        except Exception:
            print(f"watch {target}\n" + "\n".join(log), flush=True)
            raise
        finally:
            try:
                os.killpg(proc.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            proc.wait(timeout=5)
            proc.stdout.close()
        print(f"PASS watch {target} with cache enabled, legacy -> TSN2002 -> legacy", flush=True)


if __name__ == "__main__":
    for entry in (".", "src/main.ts"):
        check(entry)
