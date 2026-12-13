// Test re.test: validate a batch of email addresses and count how many are valid and invalid.
const emailRe = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

function isEmail(s: string): boolean {
  return emailRe.test(s);
}

const inputs: string[] = [
  "li.wei@example.com",
  "ops+alerts@mail.corp.cn",
  "no-at-sign.example.com",
  "two@@example.com",
  "trailing@dot.",
  "UPPER_case99@Sub.Domain.org",
  "",
  " padded@example.com ",
  "short@tld.c",
];

let ok = 0;
let bad = 0;
for (const s of inputs) {
  const valid = isEmail(s);
  if (valid) {
    ok++;
  } else {
    bad++;
  }
  console.log(`[${s}] -> ${valid}`);
}
console.log("valid", ok, "invalid", bad);
console.log(/^\s*$/.test(""), /^\s*$/.test("   "), /^\s*$/.test(" x "));
