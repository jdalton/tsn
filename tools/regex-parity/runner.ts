// The same entry point runs unmodified under Node 24 and as a tsn binary.
import { readFileSync } from "node:fs";
import process from "node:process";
import { compileRegex8 } from "../../compiler/ts/regex_c.ts";

// These are TS boundary checks. Rust compile takes valid &str and receives
// trusted symbols. It has no matching UTF-16 input length limit.
for (const [hash, pattern, reason] of [
  ["bad-name", "", "input"], ["", "ok", "input"], ["x", "a".repeat(1025), "input"],
  ["x", "\ud800", "parse"], ["x", "\udfff", "parse"],
]) {
  const result = compileRegex8(hash, pattern, "");
  if (result.kind !== "fallback" || result.reason !== reason) throw new Error("Missing regex fallback");
}

const cases: [string, string, string][] = JSON.parse(readFileSync(process.argv[2], "utf8"));
for (const [hash, pattern, flags] of cases) {
  const result = compileRegex8(hash, pattern, flags);
  if (result.kind === "fallback") {
    console.log("!" + result.reason);
  } else {
    let header = "=" + result.ncap;
    for (const [name, k] of result.names) header += " " + k + ":" + name;
    console.log(header + "\n" + result.text);
  }
}
