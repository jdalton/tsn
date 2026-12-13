// Tests charCodeAt: compute a token checksum from character codes, and count digits and upper/lowercase letters.
interface CharCounts {
  digits: number;
  lower: number;
  upper: number;
  other: number;
}

function checksum(s: string): number {
  let sum = 0;
  for (let i = 0; i < s.length; i++) {
    sum = (sum * 31 + s.charCodeAt(i)) % 1000003;
  }
  return sum;
}

function classify(s: string): CharCounts {
  const c: CharCounts = { digits: 0, lower: 0, upper: 0, other: 0 };
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code >= 48 && code <= 57) {
      c.digits++;
    } else if (code >= 97 && code <= 122) {
      c.lower++;
    } else if (code >= 65 && code <= 90) {
      c.upper++;
    } else {
      c.other++;
    }
  }
  return c;
}

const tokens: string[] = [
  "sess-2024-05-06",
  "TOKEN_ABC123",
  "user:li.wei",
  "job-0001-retry",
  "a1B2c3D4",
  "batch_20240506_01",
];

const sums: string[] = [];
let digits = 0;
let lower = 0;
let upper = 0;
let other = 0;
let total = 0;
for (let i = 0; i < tokens.length; i++) {
  const t = tokens[i];
  sums.push(t + "=" + checksum(t));
  const c = classify(t);
  digits += c.digits;
  lower += c.lower;
  upper += c.upper;
  other += c.other;
  total += t.length;
}
console.log("tokens", tokens.length, "chars", total);
console.log("digit", digits, "lower", lower, "upper", upper, "other", other);
console.log("checksums", sums.join(","));
console.log("codes", "A".charCodeAt(0), "a".charCodeAt(0), "0".charCodeAt(0), "z".charCodeAt(0));
console.log("empty", "".length, checksum(""));
