// An untyped let assigned m[1] || m[2] (the last term is a regex group, possibly undefined at runtime): stored as string | undefined
function scan(src: string): string {
  const re = /(a)|(b)|(c)/g;
  let d, n = 0;
  let m: RegExpExecArray | null;
  const out: string[] = [];
  while ((m = re.exec(src)) != null) {
    d = m[1] || m[2];
    if (!d) { out.push("none@" + m.index); continue; }
    n += d.length;
    out.push(d);
  }
  return out.join(",") + " " + n;
}
console.log(scan("xcab"), scan("bc"));
