// Test new RegExp: use a pattern assembled at runtime for search highlighting, escaping special characters in user input first.
function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlight(text: string, term: string): string {
  if (term === "") {
    return text;
  }
  const re = new RegExp(escapeRegExp(term), "gi");
  return text.replace(re, "[$&]");
}

const doc = "Cost is $5.00 (approx.) for a+b; see file[1].txt or FILE[1].TXT. 1+1=2?";
const terms: string[] = ["$5.00", "(approx.)", "a+b", "file[1].txt", "1+1=2?", "", "zzz", "."];
for (const t of terms) {
  console.log(`${t} => ${highlight(doc, t)}`);
}
console.log(escapeRegExp("^[a-z]+\\d*$"));

const re1 = new RegExp("\\d+");
const re2 = new RegExp("\\d+", "g");
const re3 = new RegExp(re2);
const re4 = new RegExp(re2, "i");
console.log(re1.source, re1.flags === "", re2.flags, re3.flags, re4.flags, re3.source === re2.source);
console.log(re1.global, re2.global, re3.global, re4.global, re4.ignoreCase);
re2.lastIndex = 3;
console.log(re3.lastIndex, new RegExp(re2).lastIndex);
console.log(new RegExp("a/b").source, new RegExp("").source, new RegExp("[/]x/").source, new RegExp("\\/").source);
console.log(String(new RegExp("a|b", "gimsuy")), `${/x\/y/g}`, /[a-z]+/i.toString(), "" + /q/.source);

// Try a set of patterns one by one.
const patterns: string[] = ["^\\d{3}-\\d{4}$", "^[A-Z]{2}\\d{6}$", "^\\w+@\\w+\\.\\w+$"];
const labels: string[] = ["phone", "passport", "email"];
const samples: string[] = ["555-1234", "AB123456", "me@site.org", "???"];
for (const sample of samples) {
  let kind = "unknown";
  for (let i = 0; i < patterns.length; i++) {
    if (new RegExp(patterns[i]).test(sample)) {
      kind = labels[i];
      break;
    }
  }
  console.log(sample, kind);
}
