// Tests percent-encoding in the query and fragment: the two places have different character sets to encode, and both differ from the path's.
function show(s: string): void {
  const u = new URL(s);
  console.log(u.search, "|", u.hash);
}

show("http://h/p?a b#c d");
show("http://h/p?quote\"x#quote\"x");
show("http://h/p?lt<gt>#lt<gt>");
show("http://h/p?back`tick#back`tick");
show("http://h/p?single'q#single'q");
show("http://h/p?brace{}|^#brace{}|^");
show("http://h/p?q=1?2?3#a#b#c");
show("http://h/p?中文=值#片段");
show("http://h/p?%41%zz%#%41%zz%");
show("custom://h/p?single'q#single'q");

// Count separately the ASCII characters encoded in the query and in the fragment.
let inQuery = "";
let inHash = "";
for (let c = 32; c < 127; c++) {
  const ch = String.fromCharCode(c);
  if (ch === "#") continue;
  const u = new URL("http://h/p?x" + ch + "y#x" + ch + "y");
  if (u.search !== "?x" + ch + "y") inQuery += ch;
  if (u.hash !== "#x" + ch + "y") inHash += ch;
}
console.log("查询里编码: [" + inQuery + "]");
console.log("片段里编码: [" + inHash + "]");
