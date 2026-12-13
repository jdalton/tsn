// Test multiple optional groups: break a URL into scheme, host, port, path, query string, and fragment, then parse the query string into key-value pairs.
const urlRe = /^(?:([a-z][a-z0-9+.-]*):\/\/)?([^\/:?#]+)(?::(\d+))?(\/[^?#]*)?(?:\?([^#]*))?(?:#(.*))?$/i;

function show(url: string): void {
  const m = urlRe.exec(url);
  if (m === null) {
    console.log(url, "=> not a url");
    return;
  }
  const scheme = m[1] ?? "(none)";
  const host = m[2];
  const port = m[3] !== undefined ? Number(m[3]) : scheme === "https" ? 443 : 80;
  const path = m[4] ?? "/";
  const query = m[5] ?? "";
  const hash = m[6] ?? "";
  console.log(`${scheme} | ${host} | ${port} | ${path} | ${query} | ${hash}`);
  if (query !== "") {
    for (const pair of query.split(/&/)) {
      const kv = /^([^=]*)(?:=(.*))?$/.exec(pair);
      if (kv) {
        console.log("   ", kv[1], "=", kv[2] === undefined ? "(flag)" : kv[2].replace(/\+/g, " "));
      }
    }
  }
}

show("https://example.com:8443/a/b/c.html?x=1&y=two+words&debug#top");
show("http://localhost/");
show("example.org");
show("ftp://files.example.net/pub/readme.txt#L10");
show("HTTPS://MiXeD.Case.IO?only=query");
show("//bad");
const m = urlRe.exec("example.org");
if (m) {
  console.log(m.length, m[1] === undefined, m[3] === undefined, m[2].length);
}
