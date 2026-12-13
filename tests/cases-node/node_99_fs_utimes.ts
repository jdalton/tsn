// Test utimesSync / lutimesSync: seconds, numeric strings, Date, negative as now, invalid Date leaves that field alone,
// a negative number in a string is not checked as negative, and the two error kinds ENOENT and ERR_INVALID_ARG_TYPE.
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-utimes-"));

function bad(label: string, v: unknown): void {
  try {
    (fs as unknown as { utimesSync(p: string, a: unknown, m: number): void }).utimesSync(f, v, 2);
    console.log(label + ": no-error");
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.log(label + ": " + err.code + " " + err.name + " " + err.message);
  }
}

const f = path.join(root, "f.txt");
fs.writeFileSync(f, "x");
fs.utimesSync(f, 1, 2);
console.log("num", fs.statSync(f).atimeMs, fs.statSync(f).mtimeMs);
fs.utimesSync(f, "3.5", "4.25");
console.log("str", fs.statSync(f).atimeMs, fs.statSync(f).mtimeMs);
fs.utimesSync(f, new Date(5000), new Date(6000));
console.log("date", fs.statSync(f).atimeMs, fs.statSync(f).mtimeMs);
// Negative number: treated as "now"
fs.utimesSync(f, -5, -6);
const stNow = fs.statSync(f);
console.log("neg", stNow.atimeMs > 1600000000000, stNow.mtimeMs > 1600000000000, Math.abs(stNow.mtimeMs - Date.now()) < 60000);
// Invalid Date: that field is left alone (UTIME_OMIT), the other is set normally
fs.utimesSync(f, 10, 20);
fs.utimesSync(f, new Date("garbage"), 123);
const stBad = fs.statSync(f);
console.log("bad-date", stBad.atimeMs, stBad.mtimeMs);
// Negative number in a string: it is negative directly, no negative check
fs.utimesSync(f, "-5", "-6");
console.log("neg-str", fs.statSync(f).atimeMs, fs.statSync(f).mtimeMs);
// Hex and exponent forms in strings
fs.utimesSync(f, "0x10", "1e3");
console.log("hex-exp", fs.statSync(f).atimeMs, fs.statSync(f).mtimeMs);
// ENOENT: syscall is utime
try {
  fs.utimesSync(path.join(root, "none"), 1, 2);
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.log("enoent", err.code, err.syscall, err.message.split(root).join("<root>"));
}
// Not convertible to a number / NaN / Infinity: TypeError (ERR_INVALID_ARG_TYPE)
bad("bad-str", "abc");
bad("nan", NaN);
bad("inf", Infinity);

// ---- lutimesSync: change the symlink itself, not the target ----
const link = path.join(root, "link");
fs.symlinkSync(f, link);
fs.utimesSync(f, 700, 800);
fs.lutimesSync(link, 300, 400);
console.log("lutimes", fs.lstatSync(link).atimeMs, fs.lstatSync(link).mtimeMs, fs.statSync(f).atimeMs, fs.statSync(f).mtimeMs);

fs.rmSync(root, { recursive: true, force: true });
