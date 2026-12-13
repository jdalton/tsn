// Tests String(x): convert numbers and booleans to strings to build log lines, and count the characters and numeric items.
interface Field {
  key: string;
  value: number | boolean;
}

const fields: Field[] = [
  { key: "attempt", value: 3 },
  { key: "ok", value: true },
  { key: "latency", value: 12.5 },
  { key: "cached", value: false },
  { key: "retries", value: 0 },
  { key: "workers", value: 8 },
  { key: "degraded", value: false },
  { key: "ratio", value: 0.75 },
  { key: "limit", value: -1 },
  { key: "enabled", value: true },
];

const parts: string[] = [];
let numeric = 0;
let boolean = 0;
let totalChars = 0;
let numberSum = 0;
for (let i = 0; i < fields.length; i++) {
  const f = fields[i];
  const text = String(f.value);
  parts.push(f.key + "=" + text);
  totalChars += text.length;
  if (typeof f.value === "number") {
    numeric++;
    numberSum += f.value;
  } else {
    boolean++;
  }
}
const line = parts.join(" ");
console.log("fields", fields.length, "numeric", numeric, "boolean", boolean);
console.log("chars", totalChars, "numberSum", numberSum);
console.log("line", line);
console.log("length", line.length);
console.log("direct", String(42), String(-7), String(3.5), String(0));
console.log("bools", String(true), String(false), String(1 === 1));
console.log("empty", String("").length, "text", String("abc"));
