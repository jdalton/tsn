#!/usr/bin/env python3
"""Give new benchmark machines the exact toolchain of an existing one (bench/compare/run-sharded.sh needs identical tools on every
shard machine; setup.sh alone cannot pin everything: the bun canary moves, Static Hermes is built from a branch head).

  clone_tools.py <source machine name> <target machine name>...

Creates the targets if missing (bench/compare/ib.py ensure: 16 vCPU / 32 GiB / 20 GiB /data), tars /data/home/cmp/tools on the source,
sends it machine to machine (an upload URL per target; the URL is written to a file on the source and never printed), checks the
sha256, unpacks it and runs setup.sh (installs the apt packages; every tool is already there). Prints each target's versions.txt.
The API key is read by ib.py from a file and never printed.
"""
import json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import ib  # noqa: E402

TAR = "/data/home/cmp/tools-xfer.tgz"


def on(name):
    ib.NAME = name
    return ib.mid()


def run(mid, cmd, timeout=600):
    rc, out, err = ib.ex(mid, cmd, timeout)
    if rc != 0:
        sys.exit("%s: exit %s: %s" % (cmd[:60], rc, (err or out)[-400:]))
    return out


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    src_name, dsts = sys.argv[1], sys.argv[2:]
    for d in dsts:
        ib.NAME = d; ib.ensure()
    ib.NAME = src_name; src = ib.ensure()
    sha = run(src, "cd /data/home/cmp && tar cf - tools | gzip -1 > %s && sha256sum %s | cut -c1-64" % (TAR, TAR), 600).strip()
    print("source %s: tools %s" % (src_name, sha[:16]))
    script = ["cd /data/home/cmp"]
    for d in dsts:
        m = on(d)
        u = ib.api("POST", "/v1/machines/%s/files/upload-url" % m, body={"path": TAR, "parents": True, "expiresInSeconds": 3600})
        cfg = 'url = "%s"\nupload-file = "%s"\nrequest = "PUT"\n' % (u["url"], TAR)
        r = ib.api("PUT", "/v1/machines/%s/files?path=/data/home/cmp/xfer-%s.curl&parents=true" % (src, d), data=cfg.encode())
        if isinstance(r, dict) and r.get("error"):
            sys.exit("cannot write the transfer config on %s: %s" % (src_name, r["error"]))
        script.append('( curl -sS -f -K xfer-%s.curl -o /dev/null -w "%s %%{http_code} %%{time_total}s\\n"; rm -f xfer-%s.curl ) &' % (d, d, d))
    script += ["wait", "rm -f %s" % TAR]
    with tempfile.NamedTemporaryFile("w", suffix=".sh", delete=False) as f:
        f.write("\n".join(script) + "\n"); sp = f.name
    ib.NAME = src_name
    r = ib.api("PUT", "/v1/machines/%s/files?path=/data/home/cmp/xfer.sh&parents=true" % src, data=open(sp, "rb").read())
    os.unlink(sp)
    print(run(src, "bash /data/home/cmp/xfer.sh; rm -f /data/home/cmp/xfer.sh", 600).strip())
    setup = open(os.path.join(HERE, "remote/setup.sh"), "rb").read()
    for d in dsts:
        m = on(d)
        ib.api("PUT", "/v1/machines/%s/files?path=/data/home/cmp/setup-init.sh&parents=true" % m, data=setup)
        out = run(m, "cd /data/home/cmp && echo '%s  tools-xfer.tgz' | sha256sum -c - >/dev/null && rm -rf tools && tar xzf tools-xfer.tgz && "
                     "rm tools-xfer.tgz && mkdir -p runs && bash setup-init.sh > setup-init.log 2>&1; cat tools/versions.txt" % sha, 600)
        print("== %s\n%s" % (d, out.strip()))


if __name__ == "__main__":
    main()
