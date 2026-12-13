// semver: generate versions (prereleases, build metadata, loose forms) and ranges (carets, tildes, hyphens, x-ranges, unions),
// then sort, compare, test satisfaction, find the max / min satisfying versions, increment, diff and coerce.
import semver from "semver";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function ver(): string {
  let v = rnd(12) + "." + rnd(20) + "." + rnd(30);
  const k = rnd(10);
  if (k == 0) v += "-alpha." + rnd(5); else if (k == 1) v += "-beta." + rnd(3) + "." + word(); else if (k == 2) v += "-rc." + rnd(4) + "+build." + rnd(1000); else if (k == 3) v += "+sha." + word();
  return v;
}
function range(): string {
  const a = rnd(12), b = rnd(20), c = rnd(30);
  switch (rnd(10)) {
    case 0: return "^" + a + "." + b + "." + c;
    case 1: return "~" + a + "." + b;
    case 2: return ">=" + a + "." + b + "." + c + " <" + (a + 1 + rnd(3)) + ".0.0";
    case 3: return a + "." + b + ".x";
    case 4: return a + ".x || " + (a + 2) + ".x";
    case 5: return a + "." + b + "." + c + " - " + (a + 2) + "." + b;
    case 6: return "^" + a + "." + b + "." + c + "-beta.1";
    case 7: return ">" + a + "." + b + " <=" + (a + 1) + "." + rnd(20) + "." + rnd(9) + " || ^" + (a + 3) + ".1";
    case 8: return "*";
    default: return "~" + a + "." + b + "." + c + " || >=" + (a + 4) + ".0.0-0";
  }
}
const versions: string[] = [];
for (let i = 0; i < 1200; i++) versions.push(ver());
let h = 4, sat = 0, acc = 0;
const sorted = semver.sort(versions.slice());
const rs = semver.rsort(versions.slice(0, 400));
h = hash(h, sorted.slice(0, 50).join() + rs.slice(0, 50).join());
for (let i = 0; i < 1200; i++) {
  const r = range();
  const vr = semver.validRange(r);
  h = hash(h, String(vr));
  for (let j = 0; j < 40; j++) if (semver.satisfies(versions[(i * 40 + j) % versions.length], r, { includePrerelease: (i & 7) == 0 })) sat++;
  const mx = semver.maxSatisfying(versions.slice(i, i + 100), r), mn = semver.minSatisfying(versions.slice(i, i + 100), r);
  h = hash(h, String(mx) + String(mn) + String(semver.minVersion(r)));
  if (semver.intersects(r, range())) acc++;
  if (mx && semver.gtr(mx, "^1.2.3")) acc++;
}
const rel: any[] = ["major", "minor", "patch", "premajor", "preminor", "prepatch", "prerelease"];
for (let i = 0; i < versions.length; i++) {
  const a = versions[i], b = versions[(i * 7 + 1) % versions.length];
  acc += semver.compare(a, b) + semver.compareBuild(a, b) + (semver.gt(a, b) ? 2 : 0) + (semver.eq(a, b) ? 5 : 0);
  h = hash(h, String(semver.diff(a, b)) + semver.inc(a, rel[i % rel.length], "beta") + semver.major(a) + String(semver.prerelease(a)));
  const c = semver.coerce("v" + a.split("-")[0] + (i % 3 == 0 ? ".extra" : "") + " release " + word());
  h = hash(h, String(c) + String(semver.valid(" =v" + a + " ", { loose: true })) + String(semver.clean("  =v" + a + "  ")));
  const sv = new semver.SemVer(a); acc += sv.major + sv.minor + sv.patch + sv.prerelease.length + sv.build.length;
}
console.log("sat", sat, "acc", acc, "hash", h);
