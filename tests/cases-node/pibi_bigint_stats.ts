// fs.statSync(path, { bigint: true }) → BigIntStats (pi's coding-agent/src/utils/paths.ts getFileRevision: a revision string from
// dev / ino / size / mtimeNs / ctimeNs). Every numeric field is a bigint; *Ns are exact nanoseconds, *Ms = *Ns / 1000000n.
import { lstatSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function getFileRevision(path: string): string | undefined {
  try {
    const stats = statSync(path, { bigint: true });
    return `${stats.dev}:${stats.ino}:${stats.size}:${stats.mtimeNs}:${stats.ctimeNs}`;
  } catch {
    return undefined;
  }
}

const dir = mkdtempSync(join(tmpdir(), "pibi-"));
const file = join(dir, "a.txt");
writeFileSync(file, "hello bigint stats\n");
const big = statSync(file, { bigint: true });
const plain = statSync(file);
console.log(typeof big.size, big.size, big.size === BigInt(plain.size));
console.log(typeof big.dev, typeof big.ino, typeof big.mode, typeof big.nlink, typeof big.uid, typeof big.gid, typeof big.rdev, typeof big.blksize, typeof big.blocks);
console.log(big.dev === BigInt(plain.dev), big.ino === BigInt(plain.ino), big.mode === BigInt(plain.mode), big.nlink, big.uid === BigInt(plain.uid));
console.log(typeof big.mtimeNs, big.mtimeMs === big.mtimeNs / 1000000n, big.atimeMs === big.atimeNs / 1000000n, big.ctimeMs === big.ctimeNs / 1000000n, big.birthtimeMs === big.birthtimeNs / 1000000n);
console.log(big.mtimeMs === BigInt(Math.floor(plain.mtimeMs)), big.mtimeNs > 1500000000000000000n);
console.log(big.isFile(), big.isDirectory(), statSync(dir, { bigint: true }).isDirectory(), lstatSync(file, { bigint: true }).isSymbolicLink());
const r1 = getFileRevision(file);
console.log(r1 === getFileRevision(file), r1 !== undefined && r1.split(":").length, getFileRevision(join(dir, "missing")));
writeFileSync(file, "changed: a longer content than before\n");
const r2 = getFileRevision(file);
console.log(r2 !== r1, r2?.split(":")[2]);
try {
  statSync(join(dir, "nope"), { bigint: true });
} catch (e) {
  console.log((e as NodeJS.ErrnoException).code);
}
rmSync(dir, { recursive: true });
