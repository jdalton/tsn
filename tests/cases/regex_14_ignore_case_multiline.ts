// Test the i and m flags: find key-value pairs line by line in a config file, ignoring case, with ^ and $ applying to each line.
const config = [
  "# server settings",
  "Host = example.com",
  "PORT=8080",
  "",
  "  timeout =  30  ",
  "# DEBUG=true",
  "Debug = FALSE",
  "port = 9090",
].join("\n");

function getAll(key: string): string[] {
  const re = new RegExp("^[ \\t]*" + key + "[ \\t]*=[ \\t]*(.*?)[ \\t]*$", "gim");
  const out: string[] = [];
  for (const m of config.matchAll(re)) {
    out.push(m[1]);
  }
  return out;
}

console.log(getAll("port").join(","));
console.log(getAll("HOST").join(","));
console.log(getAll("debug").join(","));
console.log(getAll("timeout").join(","), getAll("missing").length);

console.log((config.match(/^#.*$/gm) ?? []).length);
console.log((config.match(/^#.*$/g) ?? []).length);
console.log((config.match(/^$/gm) ?? []).length);
console.log(config.replace(/^\s*#.*\n?/gm, "").split("\n").length);

const re = /hello/i;
console.log(re.test("Say HELLO"), re.test("HeLLo"), re.ignoreCase, re.multiline, /a/m.multiline);
console.log("Straße STRASSE strasse".match(/strasse/gi)!.length);
console.log("ÀÉÎ àéî".replace(/[àéî]/gi, "_"));
console.log(/^b/m.test("a\nb"), /^b/.test("a\nb"), /a$/m.test("a\nb"), /a$/.test("a\nb"));
