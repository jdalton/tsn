function f(lines: string[]): string {
  let out = "";
  while (lines.length > 0) {
    const cur = [];
    let i;
    for (i = 0; i < lines.length; i++) {
      if (lines[i].startsWith(">")) cur.push(lines[i]);
      else break;
    }
    lines = lines.slice(i || 1);
    out += "[" + cur.join("|") + "]";
  }
  return out;
}
console.log(f([">a", ">b", "c", ">d"]));
const a = [];
a.push(1);
a.push(2);
console.log(a.length, a[0] + a[1]);
const b = [];
for (let i = 0; i < 3; i++) b.push("s" + i);
console.log(b.join(","), b.length);
