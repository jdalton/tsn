// proper-lockfile stub comparison (async): lock/release, async repeated locking ELOCKED, mtime refreshed while held, onCompromised.
import lockfile from "proper-lockfile";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

function sleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-pl-async-"));
  const f = path.join(root, "file");
  fs.writeFileSync(f, "x");

  // Async lock then unlock
  const r1 = await lockfile.lock(f, { realpath: false });
  console.log("lock", fs.existsSync(f + ".lock"));
  await r1();
  console.log("unlock", fs.existsSync(f + ".lock"));

  // Async repeated locking: default retries 0, directly ELOCKED
  const r2 = await lockfile.lock(f, { realpath: false, stale: 2000 });
  try {
    await lockfile.lock(f, { realpath: false });
    console.log("double no-error");
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.log("double", err.code, err.message);
  }

  // mtime refreshed while held (stale 2000 -> update 1000)
  const m0 = fs.statSync(f + ".lock").mtimeMs;
  await sleep(2300);
  const m1 = fs.statSync(f + ".lock").mtimeMs;
  console.log("refreshed", m1 > m0);
  await r2();
  console.log("released", fs.existsSync(f + ".lock"));

  // onCompromised: the lock directory is deleted by someone else; the refresh timer detects it and calls back (without throwing)
  let compromised = "";
  const r3 = await lockfile.lock(f, {
    realpath: false,
    stale: 2000,
    onCompromised: (err) => {
      compromised = (err as NodeJS.ErrnoException).code ?? "";
    },
  });
  fs.rmdirSync(f + ".lock");
  await sleep(1300);
  console.log("compromised", compromised);
  await r3().catch(() => undefined);
  console.log("done", fs.existsSync(f + ".lock"));
  fs.rmSync(root, { recursive: true, force: true });
}

main();
