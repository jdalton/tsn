// Test replaceAll (the regex must have g): clean user input, escape HTML, and normalize whitespace and phone numbers.
function escapeHtml(s: string): string {
  return s
    .replaceAll(/&/g, "&amp;")
    .replaceAll(/</g, "&lt;")
    .replaceAll(/>/g, "&gt;")
    .replaceAll(/"/g, "&quot;");
}
console.log(escapeHtml(`<a href="x?a=1&b=2">Tom & "Jerry"</a>`));

function normalizePhone(s: string): string {
  const digits = s.replaceAll(/\D/g, "");
  return digits.replace(/^(\d{3})(\d{4})(\d{4})$/, "$1-$2-$3");
}
const phones: string[] = ["138 0013 8000", "(139)1234-5678", "+86 150.0000.1111", "12345"];
for (const p of phones) {
  console.log(normalizePhone(p));
}

console.log("a  b \t c\n\nd".replaceAll(/\s+/g, " "));
console.log("2024-05-17".replaceAll(/-/g, "/"), "x.y.z".replaceAll(/\./g, () => "::"));
console.log("aXbxc".replaceAll(/x/gi, (m) => (m === "X" ? "1" : "2")));
console.log("tabs\tand\ttabs".replaceAll(/\t/g, "    ").length);
console.log("__init__".replaceAll(/_/g, ""), "".replaceAll(/x/g, "y") === "", "abc".replaceAll(/(?:)/g, "-"));
const censor = /\b(darn|heck)\b/gi;
console.log("Darn it, what the HECK, darnit".replaceAll(censor, (w) => w.charAt(0) + "*".repeat(w.length - 1)));
console.log(censor.lastIndex, censor.global);
