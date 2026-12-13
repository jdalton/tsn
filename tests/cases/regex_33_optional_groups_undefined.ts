// Test groups that did not participate in the match (value is undefined): store in variables, destructure, pass to a callback and then check; parse sizes and options with optional parts.
function parseSize(s: string): string {
  const m = /^(\d+)(?:x(\d+))?(?:@(\d+)x)?(?:\s+(?<unit>px|em|rem))?$/.exec(s);
  if (!m) {
    return "invalid";
  }
  const width = m[1];
  const height = m[2];
  const scale = m[3];
  const unit = m.groups!.unit;
  let out = `w=${width}`;
  out += height === undefined ? " h=(same)" : " h=" + height;
  if (scale) {
    out += " scale=" + Number(scale) * 100 + "%";
  }
  out += " unit=" + (unit ?? "px(default)");
  console.log(height, scale, unit, !height, scale == null, String(unit));
  return out;
}

for (const s of ["640x480", "800", "1920x1080@2x", "12 em", "3x4@3x rem", "x100"]) {
  console.log(`${s} => ${parseSize(s)}`);
}

// Destructured variables behave the same.
function parseOption(arg: string): string {
  const m = /^--(no-)?([a-z][\w-]*)(?:=(.*))?$/.exec(arg);
  if (m === null) {
    return "positional " + arg;
  }
  const [, negated, name, value] = m;
  if (negated !== undefined) {
    return `${name}=false`;
  }
  return `${name}=${value ?? "true"}`;
}
console.log(["--verbose", "--no-color", "--out=dist/app.js", "--level=", "file.txt", "--x=a=b"].map((a) => parseOption(a)).join(" | "));

// The callback's group parameters.
const tidy = "10px 2 em 5 30%".replace(/(\d+)\s*(px|em|%)?/g, (_, num, unit) => (unit === undefined ? num + "px" : num + unit));
console.log(tidy);
console.log("a=1,b,c=3".replace(/(\w)(?:=(\d))?/g, (whole, key, val) => `${key}:${val ?? "-"}`));
console.log("a=1,b,c=3".replace(/(\w)(?:=(\d))?/g, (whole, key, val) => (val ? key.toUpperCase() : key) + String(val)));

// The case where none participated.
const alt = /(cat)|(dog)|(bird)/.exec("hot dog stand");
if (alt) {
  const cat = alt[1];
  const dog = alt[2];
  console.log(cat === undefined, dog, alt[3] ?? "no bird", alt.index, `${alt[1]}/${alt[2]}/${alt[3]}`);
}
