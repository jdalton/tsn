// Tests toLowerCase: normalize email domains and deduplicate, and count duplicates and the length of the local part.
const emails: string[] = [
  "Li.Wei@Example.COM",
  "wang@EXAMPLE.com",
  "zhao@Example.com",
  "li.wei@example.com",
  "sun@Mail.Example.COM",
  "chen@example.com",
  "wang@EXAMPLE.COM",
  "zhou@Mail.Example.com",
];

const seen: string[] = [];
const unique: string[] = [];
const domains: string[] = [];
let duplicates = 0;
let localChars = 0;
for (let i = 0; i < emails.length; i++) {
  const lower = emails[i].toLowerCase();
  const at = lower.indexOf("@");
  const local = lower.substring(0, at);
  const domain = lower.substring(at + 1);
  localChars += local.length;
  domains.push(domain);
  if (seen.indexOf(lower) >= 0) {
    duplicates++;
  } else {
    seen.push(lower);
    unique.push(lower);
  }
}
console.log("emails", emails.length, "unique", unique.length, "dups", duplicates);
console.log("uniqueList", unique.join(";"));
console.log("localChars", localChars, "avg", localChars / emails.length);
console.log("domains", domains.join(","));
console.log("checks", "ABC".toLowerCase(), "".toLowerCase() === "", "a1B2".toLowerCase());
console.log("upperAgain", "MiXeD".toLowerCase().length);
