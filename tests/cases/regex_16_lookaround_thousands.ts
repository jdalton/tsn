// Test lookahead and lookbehind assertions: add thousands separators to numbers, validate password strength, and extract numbers without currency symbols.
function thousands(n: string): string {
  return n.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
console.log(thousands("1"), thousands("123"), thousands("1234"), thousands("1234567"), thousands("1000000000"));
console.log(thousands("total 1234567 items and 89012 boxes"));

function strong(pw: string): boolean {
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(pw);
}
const pws = ["password", "Passw0rd", "Passw0rd!", "P@ss1", "ALLUPPER123!", "lower+UPPER+9"];
for (const p of pws) {
  console.log(p, strong(p));
}

const prices = "USD 100, $250, EUR 300, $75 and 60";
console.log((prices.match(/(?<=\$)\d+/g) ?? []).join(","));
console.log((prices.match(/(?<!\$)\b\d+/g) ?? []).join(","));
console.log((prices.match(/\b[A-Z]{3}(?= \d)/g) ?? []).join(","));
console.log(prices.replace(/(?<=\$)(\d+)/g, "$1.00"));

// Negative lookahead: identifiers that do not start with test_.
const names = ["test_login", "login", "testing", "test_", "_test_x"];
console.log(names.filter((n) => /^(?!test_)\w+$/.test(n)).join(","));
// Groups inside a lookbehind.
const m = /(?<=(\d+)-)\w+/.exec("order 42-widget");
console.log(m ? m[0] : "", m ? m[1] : "", m ? m.index : -1);
console.log("a1b2c3".split(/(?<=\d)/).join("|"), "a1b2c3".split(/(?=\d)/).join("|"));
