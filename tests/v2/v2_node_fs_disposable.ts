// Node 24 test-fs-{mkdtempDisposableSync,promises-mkdtempDisposable}.js and cleanup edge cases.
// @ts-ignore The bundled @types/node 22 predates this Node 24 API.
import fs, { mkdtempDisposableSync } from "node:fs";
// @ts-ignore The bundled @types/node 22 predates this Node 24 API.
import fsp, { mkdtempDisposable } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

function failure(fn: () => unknown): string {
  try { fn(); } catch (e: any) { return e.code; }
  return "no error";
}

async function rejected(p: Promise<unknown>): Promise<string> {
  try { await p; } catch (e: any) { return e.code; }
  return "no error";
}

async function main() {
  for (const key of ["dispose", "asyncDispose"] as const) {
    const sym = Symbol[key];
    const desc = Object.getOwnPropertyDescriptor(Symbol, key)!;
    console.log("symbol", typeof sym, sym.description, Symbol.keyFor(sym), sym === Symbol.for("nodejs." + key),
      desc.value === sym, desc.writable, desc.enumerable, desc.configurable);
  }
  const cwd = process.cwd();
  const root = fs.mkdtempSync(join(tmpdir(), "disposable-"));
  try {
    process.chdir(root);
    fs.mkdirSync("other");
    const a = mkdtempDisposableSync("a-", { encoding: "utf-8" });
    const del = a.remove;
    const dispose = a[Symbol.dispose];
    console.log("sync", a.path.startsWith("a-"), a.path.length, fs.statSync(a.path).isDirectory(),
      Object.getPrototypeOf(a) === Object.prototype, Object.keys(a).join(), typeof dispose, del !== dispose,
      Object.getOwnPropertySymbols(a)[0] === Symbol.dispose, Symbol.asyncDispose in a);
    const dir = join(root, a.path);
    fs.mkdirSync(join(dir, "nested"));
    fs.writeFileSync(join(dir, "nested/file"), "contents");
    fs.symlinkSync(join(root, "other"), join(dir, "link"));
    process.chdir("other");
    (a as any).path = "unrelated";
    (a as any).remove = () => { throw new Error("reassigned remove"); };
    console.log("sync dispose", dispose(), fs.existsSync(dir), fs.existsSync(join(root, "other")));
    dispose();
    fs.mkdirSync(dir);
    console.log("sync remove", del(), fs.existsSync(dir));

    process.chdir(root);
    const b = await mkdtempDisposable("b-");
    const asyncDel = b.remove;
    const asyncDispose = b[Symbol.asyncDispose];
    console.log("async", b.path.startsWith("b-"), b.path.length, fs.statSync(b.path).isDirectory(),
      Object.getPrototypeOf(b) === null, Object.keys(b).join(), typeof asyncDispose, asyncDel !== asyncDispose,
      Object.getOwnPropertySymbols(b)[0] === Symbol.asyncDispose, Symbol.dispose in b);
    const bdir = join(root, b.path);
    fs.mkdirSync(join(bdir, "nested"));
    fs.writeFileSync(join(bdir, "nested/file"), "contents");
    process.chdir("other");
    (b as any).path = "unrelated";
    (b as any).remove = () => { throw new Error("reassigned remove"); };
    console.log("async dispose", await asyncDispose(), fs.existsSync(bdir));
    await asyncDispose();
    fs.mkdirSync(bdir);
    console.log("async remove", await asyncDel(), fs.existsSync(bdir));
    process.chdir(root);

    const c = (fs as any).mkdtempDisposableSync("c-");
    const d = await (fs.promises as any).mkdtempDisposable("d-");
    if (process.getuid!() !== 0) {
      fs.chmodSync(root, 0o444);
      try {
        const syncCode = failure(c.remove);
        const asyncCode = await rejected(d.remove());
        if (!["EACCES", "EPERM"].includes(syncCode) || !["EACCES", "EPERM"].includes(asyncCode))
          throw new Error("cleanup should fail: " + syncCode + "/" + asyncCode);
      } finally {
        fs.chmodSync(root, 0o700);
      }
    }
    c[Symbol.dispose]();
    await d[Symbol.asyncDispose]();
    console.log("retry", fs.existsSync(c.path), fs.existsSync(d.path));

    const e = await (fsp as any).mkdtempDisposable(pathToFileURL(join(root, "e-")));
    const f = (mkdtempDisposableSync as any)(Buffer.from("f-"));
    const g = await mkdtempDisposable(new Uint8Array([103, 45]) as any);
    console.log("prefix", e.path.startsWith(join(root, "e-")), f.path.startsWith("f-"), g.path.startsWith("g-"));
    await e.remove();
    f.remove();
    await g.remove();

    fs.mkdirSync("parent");
    const h = mkdtempDisposableSync("parent/h-");
    const i = await mkdtempDisposable("parent/i-");
    fs.rmSync("parent", { recursive: true });
    fs.writeFileSync("parent", "file");
    console.log("ENOTDIR", failure(h.remove), await rejected(i.remove()));
    fs.unlinkSync("parent");

    console.log("errors", failure(() => mkdtempDisposableSync(1 as any)),
      failure(() => mkdtempDisposableSync("bad", true as any)),
      failure(() => mkdtempDisposableSync("bad\0prefix")), failure(() => mkdtempDisposableSync("missing/x")),
      failure(() => mkdtempDisposableSync(1 as any, "bogus" as any)),
      failure(() => mkdtempDisposableSync("bad", { signal: null } as any)));
    console.log("rejections", await rejected(mkdtempDisposable(1 as any)),
      await rejected(mkdtempDisposable("bad\0prefix")), await rejected(mkdtempDisposable("missing/x")),
      await rejected(mkdtempDisposable(new URL("https://example.org"))));
    console.log("remaining", fs.readdirSync(root).join());
  } finally {
    process.chdir(cwd);
    fs.rmSync(root, { force: true, recursive: true });
  }
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
