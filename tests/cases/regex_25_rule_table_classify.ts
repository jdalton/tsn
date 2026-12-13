// Test putting regexes into objects and arrays: use a rule table to classify input (integer, decimal, hex color, IPv4, date).
interface Rule {
  name: string;
  re: RegExp;
}

const rules: Rule[] = [
  { name: "int", re: /^[+-]?\d+$/ },
  { name: "float", re: /^[+-]?(?:\d+\.\d*|\.\d+)(?:e[+-]?\d+)?$/i },
  { name: "hex-color", re: /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i },
  { name: "ipv4", re: /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/ },
  { name: "date", re: /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/ },
  { name: "identifier", re: /^[A-Za-z_$][\w$]*$/ },
];

function classify(s: string): string {
  for (const r of rules) {
    if (r.re.test(s)) {
      return r.name;
    }
  }
  return "other";
}

const inputs: string[] = ["42", "-7", "3.14", ".5e-3", "#fff", "#12AB9f", "#12345", "192.168.1.254", "256.1.1.1", "2024-02-30", "2024-13-01", "_private$1", "9lives", ""];
const counts = new Map<string, number>();
for (const s of inputs) {
  const kind = classify(s);
  counts.set(kind, (counts.get(kind) ?? 0) + 1);
  console.log(`${s === "" ? "(empty)" : s} : ${kind}`);
}
for (const r of rules) {
  console.log(r.name, counts.get(r.name) ?? 0, r.re.flags === "" ? "-" : r.re.flags, r.re.source.length);
}
console.log("other", counts.get("other") ?? 0);
