export {};
// Audit 161e: node:timers/promises (ref:false + setInterval), node:fs rmSync/rm/fs.promises.rm (force:true TOCTOU race
// + ENOTDIR/maxRetries parity), runtime import.meta.resolve (ERR_MODULE_NOT_FOUND, zero stderr noise), util.formatWithOptions.
import { spawn, spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as fsp from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { setTimeout as sleep, setImmediate as imm, setInterval as every, scheduler } from "node:timers/promises";
import * as util from "node:util";

const mode = process.env.V2_AUDIT161E_CHILD;

if (mode === "unref-timeout") {
  // An unref'd 60s timer must NOT keep the event loop alive: process exits immediately.
  void sleep(60000, "never", { ref: false }).then(() => console.log("BAD_FIRED"));
  console.log("unref-timeout-armed");
} else if (mode === "unref-interval") {
  // An unref'd 60s setInterval must NOT keep the event loop alive either.
  const it = every(60000, "never", { ref: false });
  void it.next().then(() => console.log("BAD_INTERVAL_FIRED"));
  console.log("unref-interval-armed");
} else if (mode === "rm-racer") {
  // Concurrent racer: repeatedly rmSync(file, { force: true }) and rmSync(tree, { recursive: true, force: true })
  // and fs.promises.rm(file, { force: true }) in lockstep with parent.
  const dir = process.env.V2_AUDIT161E_DIR!;
  const rounds = 60;
  let errs = 0;
  (async () => {
    for (let i = 0; i < rounds; i++) {
      const f = path.join(dir, `f-${i}.json`);
      const t = path.join(dir, `t-${i}`);
      const p = path.join(dir, `p-${i}.json`);
      try { fs.rmSync(f, { force: true }); } catch (e: any) { errs++; console.error("child f", e.code); }
      try { fs.rmSync(t, { recursive: true, force: true }); } catch (e: any) { errs++; console.error("child t", e.code); }
      try { await fsp.rm(p, { force: true }); } catch (e: any) { errs++; console.error("child p", e.code); }
    }
    console.log("racer-errs", errs);
  })();
} else {
  async function main(): Promise<void> {
    const args = process.argv.slice(1);

    // ---- 1. timers/promises: ref: false + setInterval ----
    const keep = setInterval(() => {}, 20);
    console.log("sleep-unref", await sleep(5, "ok-sleep", { ref: false }));
    console.log("imm-unref", await imm("ok-imm", { ref: false }));
    console.log("sched-unref", await scheduler.wait(5, { ref: false } as any));

    // Unref'd 60s timers in child processes must exit immediately without waiting 60s
    for (const m of ["unref-timeout", "unref-interval"]) {
      const t0 = Date.now();
      const r = spawnSync(process.execPath, args, {
        env: { ...process.env, V2_AUDIT161E_CHILD: m },
        encoding: "utf8",
        timeout: 5000,
      });
      const dt = Date.now() - t0;
      console.log(m, r.status, r.stdout.trim(), r.stderr.trim(), dt < 3000 ? "fast" : "slow");
    }

    // setInterval: 3 ticks then break (cleans up interval)
    const ticks: string[] = [];
    for await (const v of every(5, "t", { ref: false })) {
      ticks.push(v);
      if (ticks.length === 3) break;
    }
    console.log("interval-ticks", ticks.join(","));

    // setInterval: pre-aborted signal
    const ac1 = new AbortController();
    ac1.abort("pre-reason");
    try {
      for await (const _v of every(10, "x", { signal: ac1.signal })) {
        console.log("BAD_PRE");
      }
    } catch (e: any) {
      console.log("interval-pre-abort", e.name, e.code, e.cause);
    }

    // setInterval: mid-wait abort
    const ac2 = new AbortController();
    setTimeout(() => ac2.abort("mid-reason"), 15);
    try {
      for await (const _v of every(200, "y", { signal: ac2.signal })) {
        console.log("BAD_MID");
      }
    } catch (e: any) {
      console.log("interval-mid-abort", e.name, e.code, e.cause);
    }

    // setInterval: invalid ref option
    try {
      const bad = every(10, "z", { ref: "nope" as any });
      await bad.next();
    } catch (e: any) {
      console.log("interval-bad-ref", e.name, e.code);
    }

    // setTimeout: invalid ref option rejects promise (not sync throw)
    let syncThrew = false;
    let asyncCode = "";
    try {
      const p = sleep(1, "x", { ref: 123 as any });
      await p.catch((e: any) => { asyncCode = e.code; });
    } catch {
      syncThrew = true;
    }
    console.log("sleep-bad-ref", syncThrew, asyncCode);
    clearInterval(keep);

    // ---- 2. fs.rmSync / fs.rm / fs.promises.rm ----
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "v2-rm-audit-"));
    try {
      const file = path.join(tmp, "regular");
      fs.writeFileSync(file, "hello");
      const subThroughFile = path.join(file, "child");
      const missing = path.join(tmp, "does-not-exist");
      const subDir = path.join(tmp, "subdir");
      fs.mkdirSync(subDir);

      // Missing path
      fs.rmSync(missing, { force: true });
      await fsp.rm(missing, { force: true });
      await new Promise<void>((res, rej) => fs.rm(missing, { force: true }, (e) => (e ? rej(e) : res())));
      console.log("rm-missing-force", "ok");

      for (const [label, fn] of [
        ["rmSync-missing-noforce", () => fs.rmSync(missing, { force: false })],
        ["rmSync-dir-norec", () => fs.rmSync(subDir)],
        ["rmSync-enotdir-rec-force", () => fs.rmSync(subThroughFile, { force: true, recursive: true })],
        ["rmSync-enotdir-force", () => fs.rmSync(subThroughFile, { force: true })],
        ["rmCb-enotdir-rec-force", () => new Promise<void>((res, rej) => fs.rm(subThroughFile, { force: true, recursive: true }, (e) => (e ? rej(e) : res())))],
        ["fspRm-enotdir-rec-force", () => fsp.rm(subThroughFile, { force: true, recursive: true })],
        ["rmSync-bad-maxRetries", () => fs.rmSync(missing, { force: true, maxRetries: -1 })],
        ["rmSync-bad-retryDelay", () => fs.rmSync(missing, { force: true, retryDelay: -1 })],
      ] as [string, () => unknown][]) {
        try {
          await fn();
          console.log(label, "OK");
        } catch (e: any) {
          console.log(label, "ERR", e.code);
        }
      }

      // Concurrent multi-process TOCTOU race test (parent + child delete same 60 files/trees simultaneously)
      const raceDir = path.join(tmp, "race");
      fs.mkdirSync(raceDir);
      const rounds = 60;
      for (let i = 0; i < rounds; i++) {
        fs.writeFileSync(path.join(raceDir, `f-${i}.json`), String(i));
        const t = path.join(raceDir, `t-${i}`);
        fs.mkdirSync(path.join(t, "nested"), { recursive: true });
        fs.writeFileSync(path.join(t, "nested", "a.txt"), "x");
        fs.writeFileSync(path.join(raceDir, `p-${i}.json`), String(i));
      }
      const child = spawn(process.execPath, args, {
        env: { ...process.env, V2_AUDIT161E_CHILD: "rm-racer", V2_AUDIT161E_DIR: raceDir },
        stdio: ["ignore", "pipe", "pipe"],
      });
      let childOut = "";
      let childErr = "";
      child.stdout.setEncoding("utf8");
      child.stderr.setEncoding("utf8");
      child.stdout.on("data", (d: string) => { childOut += d; });
      child.stderr.on("data", (d: string) => { childErr += d; });
      let parentErrs = 0;
      for (let i = 0; i < rounds; i++) {
        try { fs.rmSync(path.join(raceDir, `f-${i}.json`), { force: true }); } catch { parentErrs++; }
        try { fs.rmSync(path.join(raceDir, `t-${i}`), { recursive: true, force: true }); } catch { parentErrs++; }
        try { await fsp.rm(path.join(raceDir, `p-${i}.json`), { force: true }); } catch { parentErrs++; }
      }
      const code = await new Promise<number | null>((res) => child.on("close", res));
      console.log("rm-race", parentErrs, code, childOut.trim(), childErr.trim(), fs.readdirSync(raceDir).length);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }

    // ---- 3. Runtime import.meta.resolve(specifier) ----
    const dynResolve = (s: string): string => import.meta.resolve(s);
    console.log("resolve-builtins", dynResolve("fs"), dynResolve("node:path"), dynResolve("node:sea"));
    const baseDir = new URL(".", import.meta.url).href;
    console.log("resolve-rel", dynResolve("./foo.js") === baseDir + "foo.js", dynResolve(".") === baseDir);
    console.log("resolve-urls", dynResolve("file:///tmp/abc.js"), dynResolve("https://example.com/a.js"), dynResolve("node:nonexistent"));
    for (const missingPkg of ["@cursor/sdk", "no-such-pkg-xyz", ""]) {
      try {
        dynResolve(missingPkg);
        console.log("resolve-missing", missingPkg, "UNEXPECTED_OK");
      } catch (e: any) {
        console.log("resolve-missing", missingPkg || "<empty>", e.code);
      }
    }

    // ---- 4. util.formatWithOptions with full options ----
    const deep = { a: { b: { c: { d: 1 } } } };
    console.log("fwo-depth1", util.formatWithOptions({ depth: 1 }, "%O", deep));
    console.log("fwo-depth1-tail", util.formatWithOptions({ depth: 1 }, deep));
    console.log("fwo-depth1-o", util.formatWithOptions({ depth: 1 }, "%o", deep));
    console.log("fwo-depth1-s", util.formatWithOptions({ depth: 1 }, "%s", deep));
    console.log("fwo-debug-opts", util.formatWithOptions({ hideDate: true, depth: 0 } as any, "%O %s", deep, "hi"));
    // Undici-style [util.inspect.custom](depth, options) calling formatWithOptions(options, ...)
    const undiciLike = {
      [util.inspect.custom](_depth: number, options: any): string {
        return `MockResp ${util.formatWithOptions(options, { status: 200, nested: { x: 1 } })}`;
      },
    };
    console.log("fwo-custom-inspect", util.inspect(undiciLike, { depth: 1, colors: false }));
  }
  main();
}
