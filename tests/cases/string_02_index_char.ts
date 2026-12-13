// Tests indexing to get a character: use s[i] to get the first and last letter of a display name, and reverse a username by character.
function initials(display: string): string {
  let out = "";
  let atStart = true;
  for (let i = 0; i < display.length; i++) {
    const ch = display[i];
    if (ch === " ") {
      atStart = true;
      continue;
    }
    if (atStart) {
      out += ch;
      atStart = false;
    }
  }
  return out;
}

function reverse(s: string): string {
  let out = "";
  for (let i = s.length - 1; i >= 0; i--) {
    out += s[i];
  }
  return out;
}

function lastChar(s: string): string {
  if (s.length === 0) {
    return "";
  }
  return s[s.length - 1];
}

const names: string[] = [
  "li wei",
  "zhang san",
  "wang xiao ming",
  "chen",
  "zhao liu",
  "sun qi",
  "zhou ba",
  "wu jiu",
];

let vowelEnds = 0;
let totalLetters = 0;
const rows: string[] = [];
for (let i = 0; i < names.length; i++) {
  const name = names[i];
  const ini = initials(name);
  const last = lastChar(name);
  totalLetters += name.length;
  if (last === "a" || last === "i" || last === "u") {
    vowelEnds++;
  }
  rows.push(name + "|" + ini + "|" + reverse(name) + "|" + last);
}
const probe = "ABCDEFG";
console.log("rows", rows.length, "letters", totalLetters, "vowelEnds", vowelEnds);
console.log("joined", rows.join(";"));
console.log("probe", probe[0], probe[3], probe[6], probe.charAt(100) === "");
console.log("sample", initials(names[2]), reverse(names[0]), lastChar(""));
