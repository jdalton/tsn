// Tests the error on parse failure: it is both TypeError and Error, its name, message, and string form; finally still runs.
function attempt(s: string): string {
  try {
    return "好 " + new URL(s).host;
  } catch (e) {
    if (e instanceof TypeError) return "TypeError|" + e.name + "|" + e.message + "|" + String(e);
    if (e instanceof Error) return "Error|" + e.message;
    return "别的";
  }
}
console.log(attempt("http://ok.example/"));
console.log(attempt("bad"));
console.log(attempt("http://bad host/"));

// The error can be rethrown or replaced with your own.
class ConfigError extends Error {
  key: string;
  constructor(key: string, message: string) {
    super(message);
    this.name = "ConfigError";
    this.key = key;
  }
}

function readUrl(key: string, value: string): URL {
  try {
    return new URL(value);
  } catch (e) {
    throw new ConfigError(key, "配置项 " + key + " 不是有效的地址: " + (e instanceof Error ? e.message : "?"));
  }
}

const config: Record<string, string> = { api: "https://api.example.com", cdn: "cdn.example.com", docs: "https://docs.example.com/v2" };
let done = 0;
for (const key of Object.keys(config)) {
  try {
    const u = readUrl(key, config[key]);
    console.log(key, "->", u.origin);
  } catch (e) {
    if (e instanceof ConfigError) console.log(e.name, e.key, e.message);
  } finally {
    done++;
  }
}
console.log(done);

// Code after the throw point does not run.
let reached = false;
try {
  const u = new URL("::::");
  reached = true;
  console.log(u.href);
} catch {
  console.log("接住了", reached);
}

// When setting href fails, converting to a string carries the error code.
const u = new URL("http://example.com/");
try {
  u.href = "nope";
} catch (e) {
  console.log(String(e), e instanceof TypeError);
}
console.log(u.href);
