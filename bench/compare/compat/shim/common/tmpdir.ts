// TypeScript port of Node's test/common/tmpdir.js (v24.22.2), simplified: the temporary directory is
// <cwd>/.tmp.0 (the runner starts every test with its own directory as cwd), removed with fs.rmSync
// (without the original's maxRetries: 3, which only matters for EBUSY/EPERM races on Windows),
// and without the process.chdir(testRoot) before the final removal (also only there to avoid EBUSY).
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// See index.ts: false only in the informational "relaxed" variant (then the directory is not removed at exit).
const VERIFY_AT_EXIT = true;
const testRoot = process.cwd();
let tmpPath = path.join(testRoot, '.tmp.0');
let firstRefresh = true;

export function refresh(useSpawn?: any) {
  fs.rmSync(tmpPath, { recursive: true, force: true });
  fs.mkdirSync(tmpPath);
  if (VERIFY_AT_EXIT && firstRefresh) {
    firstRefresh = false;
    process.on('exit', () => {
      fs.rmSync(tmpPath, { recursive: true, force: true });
    });
  }
}

export function resolve(...paths: string[]): string {
  return path.resolve(tmpPath, ...paths);
}

export function hasEnoughSpace(size: number): boolean {
  const { bavail, bsize } = fs.statfsSync(tmpPath);
  return bavail >= Math.ceil(size / bsize);
}

export function fileURL(...paths: string[]): URL {
  const fullPath = path.resolve(tmpPath + path.sep, ...paths);
  return pathToFileURL(fullPath);
}

export { tmpPath as path };
