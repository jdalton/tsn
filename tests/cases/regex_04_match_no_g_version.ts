// Test s.match (without g): validate and break down semantic version numbers and compare the order of two versions.
interface Version {
  major: number;
  minor: number;
  patch: number;
  pre: string;
}

function parseVersion(s: string): Version | null {
  const m = s.match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.]+))?$/);
  if (!m) {
    return null;
  }
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), pre: m[4] ?? "" };
}

function compare(a: Version, b: Version): number {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  if (a.patch !== b.patch) return a.patch - b.patch;
  if (a.pre === b.pre) return 0;
  if (a.pre === "") return 1;
  if (b.pre === "") return -1;
  return a.pre < b.pre ? -1 : 1;
}

const raw: string[] = ["1.2.3", "v2.0.0", "1.10.0-beta.1", "1.10.0", "01.2", "3.4.5.6", "v0.0.1-rc.2", "x.y.z"];
const good: Version[] = [];
for (const r of raw) {
  const v = parseVersion(r);
  if (v === null) {
    console.log(r, "-> invalid");
  } else {
    console.log(r, "->", v.major, v.minor, v.patch, v.pre === "" ? "(release)" : v.pre);
    good.push(v);
  }
}
good.sort(compare);
console.log(good.map((v) => `${v.major}.${v.minor}.${v.patch}${v.pre === "" ? "" : "-" + v.pre}`).join(" < "));

const m = "build 7 of 12".match(/(\d+) of (\d+)/);
if (m) {
  console.log(m.index, m[0], m.length, m.input);
}
