// Standalone differential gate. See README.md in this directory.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import ts from "typescript";

assert.equal(process.versions.node.split(".")[0], "24", "Node 24 required");
process.chdir(resolve(import.meta.dirname, "../.."));
const env = { ...process.env, TSN_NO_TELEMETRY: "1", TSN_V2_REGEX_C16: "0" };
const stage0 = process.env.STAGE0 || "target/release/tsn";
const runner = "tools/regex-parity/runner.ts";
execFileSync(process.execPath, ["node_modules/typescript/bin/tsc", "--strict", "--target", "ESNext",
  "--module", "ESNext", "--moduleResolution", "Bundler", "--allowImportingTsExtensions", "--noEmit", runner],
  { stdio: "inherit" });
const sha = s => createHash("sha256").update(s).digest("hex");
const cases = [];
const seen = new Set();

function add(pattern, flags = "", expected = "") {
  const key = JSON.stringify([pattern, flags]);
  if (seen.has(key) && !expected) return;
  seen.add(key);
  cases.push({ hash: sha(key).slice(0, 16), pattern, flags, expected });
}

// Use the TypeScript parser so division, comments, escaped slashes and string
// literal escapes have their source-language meaning. No fixture is executed.
function visit(n) {
  if (ts.isRegularExpressionLiteral(n)) {
    const slash = n.text.lastIndexOf("/");
    add(n.text.slice(1, slash), n.text.slice(slash + 1));
  } else if ((ts.isNewExpression(n) || ts.isCallExpression(n))
    && ts.isIdentifier(n.expression) && n.expression.text === "RegExp"
    && n.arguments?.length >= 1 && n.arguments.length <= 2 && n.arguments.every(ts.isStringLiteralLike)) {
    add(n.arguments[0].text, n.arguments[1]?.text);
  }
  ts.forEachChild(n, visit);
}

for (const file of readdirSync("tests/v2").sort()) {
  if (!file.endsWith(".ts")) continue;
  visit(ts.createSourceFile(file, readFileSync(join("tests/v2", file), "utf8"), ts.ScriptTarget.Latest));
}
const fixtures = cases.length;
assert.ok(fixtures >= 600, "missing tests/v2 patterns");

for (const flags of ["", "g", "d", "m", "i", "s", "u", "y", "iu", "dgimsuy", "gg"]) {
  for (const pattern of [
    "^([a-z]+)(?<tail>.+?)\\k<tail>$", "(?<=x{1,2})\\b(?:foo|fox|foo.*|bar)\\B",
    "\\s+([_$\\w]+)\\s*=\\s*([\"'])(.*?)\\2", "^[^\\n]*?([a-z0-9]{2,6})?$",
    "(?:(a*)|(b+)){1,3}?c", "(?=([a-z]+))\\1(?!.{3})", "(?:xy){2,4}z", "(?:a[bc]){3}",
    "\\k<next>\\1(?<next>a)", "a\\0\\x01\\t\\n\\?\"\\\\ÿ", "[a-cf-hk-pq-vx-zä-ü]+[13579]",
    "[KſẞŸÅμ]+[^A-Zà-þ]?", "😀+\\ud83d\\ude00?", "(?:(x|y)+)*z", "(?<=([ab])\\1)z",
  ]) add(pattern, flags, "=");
}
for (const pattern of ["", "[]", "[^]", "a{b}", "\\x", "\\k", "[a-\\d]", "[\\c_]", "\\cA", "a{1048576}", "()".repeat(200),
  "x".repeat(1024), "(".repeat(99) + ")".repeat(99), "a(?:(?:(?:$)+)+)+b"]) {
  add(pattern, "", "=");
}
for (const pattern of ["\\u{1f600}", "[😀-🙏]", "[\\ud800\\udc00-\\u{10ffff}]", "\\u{212a}"]) add(pattern, "iu", "=");
for (const [pattern, flags] of [
  ["a", "v"], ["a", "z"], ["a", "uv"], ["\\p{Letter}", "u"], ["\\u{110000}", "u"],
  ["\\x", "u"], ["a{b}", "u"], ["[a-\\d]", "u"], ["[😀]"], ["("], [")"], ["\\"], ["["],
  ["[z-a]"], ["a{3,2}"], ["a{1048577}"], ["\\1"], ["\\01"], ["\\9"], ["\\c"],
  ["(?i:a)"], ["(?<a>x)(?<a>y)"], ["(?<1>x)"], ["(?<x>a)\\k<bad>"], ["(?=a)+"],
  ["a**"], ["^+"], ["{1}"], ["(".repeat(100) + ")".repeat(100)], ["()".repeat(201)],
]) add(pattern, flags, "!parse");
add("(a)?".repeat(160), "", "!size");
const extra = cases.length;
for (const path of process.argv.slice(2)) {
  visit(ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest));
}

// Build only the reference modules, with their real rustc-hash dependency.
// Drop the unrelated MIR and program-table entry points. No compiler edits,
// public probe API, or full tsn rebuild are needed.
function oracle(dir) {
  const source = readFileSync("src/regex_c.rs", "utf8");
  const mir = source.indexOf("/// `new RegExp(");
  const resume = source.indexOf("/// (pattern, flags) of a mark");
  const table = source.indexOf("/// The program's matchers");
  assert.ok(mir > 0 && resume > mir && table > resume && source.slice(resume, table).includes("fn compile("));
  const probe = readFileSync("tools/regex-parity/probe.rs", "utf8");
  writeFileSync(join(dir, "regex_c.rs"), source.slice(0, mir) + source.slice(resume, table) + probe);
  copyFileSync("src/regex_parse.rs", join(dir, "regex_parse.rs"));
  writeFileSync(join(dir, "main.rs"), "#![allow(dead_code)]\nmod regex_parse;\nmod regex_c;\nfn main() { regex_c::probe(); }\n");
  const version = /name = "rustc-hash"\nversion = "([^"]+)"/.exec(readFileSync("Cargo.lock", "utf8"))[1];
  writeFileSync(join(dir, "Cargo.toml"), `[package]
name = "regex-oracle"
version = "0.0.0"
edition = "2024"
[[bin]]
name = "regex-oracle"
path = "main.rs"
[dependencies]
rustc-hash = "=${version}"
`);
  const hex = s => Buffer.from(s).toString("hex");
  const input = cases.map(({hash, pattern, flags}) => `${hash}\t${hex(pattern)}\t${hex(flags)}\n`).join("");
  return execFileSync("cargo", ["run", "--quiet", "--manifest-path", join(dir, "Cargo.toml"), "--target-dir", join(dir, "target")],
    { input, env, maxBuffer: 64 << 20 });
}

function split(output) {
  const records = output.toString().split(/(?=^[!=])/m);
  assert.equal(records.length, cases.length);
  return records;
}

function check(label, actual, reference) {
  if (actual.equals(reference)) return;
  const a = split(actual), b = split(reference);
  const diffs = cases.flatMap((c, i) => a[i] === b[i] ? [] : [i]);
  for (const i of diffs.slice(0, 5)) {
    let at = 0;
    while (a[i][at] === b[i][at]) at++;
    console.error(label, i, cases[i], "byte", at, "\nexpected", b[i].slice(Math.max(at - 60, 0), at + 100),
      "\nreceived", a[i].slice(Math.max(at - 60, 0), at + 100));
  }
  throw Error(`${label}: ${diffs.length} records differ`);
}

mkdirSync("target", { recursive: true });
const dir = mkdtempSync(resolve("target/regex-parity-"));
try {
  const input = join(dir, "cases.json");
  const native = join(dir, "native");
  writeFileSync(input, JSON.stringify(cases.map(c => [c.hash, c.pattern, c.flags])));
  const reference = oracle(dir);
  const records = split(reference);
  for (let i = 0; i < cases.length; i++) {
    assert.ok(records[i].startsWith(cases[i].expected), JSON.stringify(cases[i]));
  }
  const opts = { env, maxBuffer: 64 << 20 };
  const node = execFileSync(process.execPath, [runner, input], opts);
  check("Node", node, reference);
  execFileSync(stage0, ["build", "--no-cache", runner, "-o", native], { env, stdio: "inherit" });
  check("tsn", execFileSync(native, [input], opts), reference);
  for (const [label, rows] of [["tests/v2", records.slice(0, fixtures)], ["extra", records.slice(fixtures, extra)],
    ["additional files", records.slice(extra)]]) {
    if (!rows.length) continue;
    const count = marker => rows.filter(r => r.startsWith(marker)).length;
    console.log(`${label}: ${rows.length} patterns, ${count("=")} compiled, ${count("!parse")} parse fallbacks, ${count("!size")} size fallbacks`);
  }
  const c = records.filter(r => r.startsWith("=")).map(r => r.slice(r.indexOf("\n") + 1, -1)).join("");
  console.log(`Rust = Node ${process.version} = tsn native, ${reference.length} bytes including headers and fallbacks`);
  console.log(`Generated C only: ${Buffer.byteLength(c)} bytes, SHA-256 ${sha(c)}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
