// Tests trim: clean input fields containing spaces, tabs, and newlines, and count the whitespace characters removed.
const raw: string[] = [
  "  alice  ",
  "\tbob\t",
  "  charlie",
  "dave   ",
  "   ",
  "\n eve \n",
  "frank",
  "  grace  ",
  "\t\t",
  "  henry  ",
];

const cleaned: string[] = [];
let removed = 0;
let kept = 0;
let empty = 0;
let totalChars = 0;
for (let i = 0; i < raw.length; i++) {
  const t = raw[i].trim();
  removed += raw[i].length - t.length;
  if (t.length === 0) {
    empty++;
    continue;
  }
  kept++;
  totalChars += t.length;
  cleaned.push(t);
}
console.log("raw", raw.length, "kept", kept, "empty", empty, "removed", removed);
console.log("chars", totalChars, "joined", cleaned.join(","));
console.log("lengths", cleaned.join(":"), "longest", cleaned[cleaned.length - 1].length);
console.log("inner", "  a b  ".trim(), "tab", "\tx\ty\t".trim());
console.log("noop", "abc".trim() === "abc", "all", "    ".trim() === "");
