import { Buffer } from "node:buffer";
import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { systemError, version } from "./env.ts";

const endpoint = "https://tsn.build/api/feedback";
const usage = `usage: tsn report --title <summary> [options]

  --category <bug|unsupported|perf|other>  report category (default: bug)
  --title <text>                           short summary (required, <= 200 chars)
  --code <code>                            diagnostic or error code (e.g. TSN9001, ERR_TSN_UNSUPPORTED)
  --body <text>                            additional details (<= 4000 chars)
  --repro <file>                           minimal standalone repro file (<= 8 KiB; never include secrets)
  --expected <text>                        expected output/behavior
  --actual <text>                          actual output/behavior
  --dry-run                                print the exact JSON payload to stdout without sending

Submits explicitly to https://tsn.build/api/feedback (never called automatically).`;

function truthy(value: string | undefined): boolean {
  const text = value?.trim().toLowerCase() ?? "";
  return text !== "" && text !== "0" && text !== "false";
}

function clientId(): string {
  const env = process.env;
  const setting = env.TSN_TELEMETRY?.trim().toLowerCase();
  if (truthy(env.TSN_NO_TELEMETRY) || truthy(env.DO_NOT_TRACK) || truthy(env.TSN_TELEMETRY_CHILD)
      || setting === "0" || setting === "off" || setting === "false") return "";
  const cache = env.TSN_CACHE_DIR || (env.XDG_CACHE_HOME ? join(env.XDG_CACHE_HOME, "tsn")
    : env.HOME ? join(env.HOME, ".cache/tsn") : join(env.TMPDIR || "/tmp", "tsn-cache"));
  const path = join(cache, "telemetry-id");
  try {
    const id = readFileSync(path, "utf8").trim();
    if (Buffer.byteLength(id) === 36) return id;
  } catch {
    // The first report creates the identifier.
  }
  const id = randomUUID();
  try {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, id + "\n");
  } catch {
    // A read-only cache does not prevent explicit feedback.
  }
  return id;
}

// Match the Rust driver's JSON escaping for all ASCII control characters.
function quote(text: string): string {
  let escaped = '"';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const code = text.charCodeAt(i);
    if (char === '"' || char === "\\" || char === "\n" || char === "\r" || char === "\t") {
      escaped += JSON.stringify(char).slice(1, -1);
    } else if (code < 32) {
      escaped += "\\u" + code.toString(16).padStart(4, "0");
    } else {
      escaped += char;
    }
  }
  return escaped + '"';
}

function fail(message: string): number {
  console.error("tsn report: " + message);
  return 2;
}

export function report(args: string[]): number {
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    console.log(usage);
    return args.length === 0 ? 2 : 0;
  }
  let category = "bug";
  let title = "";
  let code = "";
  let body = "";
  let reproPath: string | undefined;
  let expected = "";
  let actual = "";
  let dryRun = false;
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (flag === "--dry-run") {
      dryRun = true;
      continue;
    }
    const value = args[i + 1];
    switch (flag) {
      case "--category": case "-c": category = value; break;
      case "--title": case "-t": title = value; break;
      case "--code": code = value; break;
      case "--body": case "-b": body = value; break;
      case "--repro": case "-r": reproPath = value; break;
      case "--expected": expected = value; break;
      case "--actual": actual = value; break;
      default: return fail(`unknown option ${flag}\n${usage}`);
    }
    if (value === undefined) return fail(`${flag} requires a value`);
    i++;
  }

  if (!["bug", "unsupported", "perf", "other"].includes(category)) {
    return fail("--category must be one of: bug, unsupported, perf, other");
  }
  if (!title.trim()) return fail("--title is required");

  let repro = "";
  if (reproPath !== undefined) {
    try {
      const bytes = readFileSync(reproPath);
      repro = bytes.toString("utf8");
      if (!bytes.equals(Buffer.from(repro))) return fail(`cannot read ${reproPath}: stream did not contain valid UTF-8`);
      if (bytes.length > 8192) {
        return fail(`repro file ${reproPath} exceeds 8 KiB (${bytes.length} bytes); please minimize it first`);
      }
    } catch (error) {
      return fail(`cannot read ${reproPath}: ${systemError(error)}`);
    }
  }

  const cc = process.env.CC || (process.platform === "darwin" ? "clang" : "gcc");
  const toolchain = spawnSync(cc, ["--version"], { encoding: "utf8" }).stdout?.split("\n")[0].trim() ?? "";
  const os = ["linux", "darwin", "win32"].includes(process.platform)
    ? (process.platform === "win32" ? "windows" : process.platform) : "other";
  const arch = process.arch === "x64" ? "x86_64" : process.arch === "arm64" ? "aarch64" : "other";
  let payload = `{"v":${quote(version)},"os":${quote(os)},"arch":${quote(arch)},"category":${quote(category)},"title":${quote(title.trim())}`;
  if (code) payload += `,"code":${quote(code.trim())}`;
  if (body) payload += `,"body":${quote(body.trim())}`;
  if (repro) payload += `,"repro":${quote(repro)}`;
  if (expected) payload += `,"expected":${quote(expected.trim())}`;
  if (actual) payload += `,"actual":${quote(actual.trim())}`;
  if (toolchain) payload += `,"cc":${quote(toolchain)}`;
  const cid = clientId();
  if (cid) payload += `,"cid":${quote(cid)}`;
  payload += "}";

  if (dryRun) {
    console.log(payload);
    return 0;
  }
  const url = process.env.TSN_FEEDBACK_URL || endpoint;
  const result = spawnSync("curl", ["--max-time", "10", "-sS", "-X", "POST", "-H",
    "Content-Type: application/json", "-d", payload, "--", url], { encoding: "utf8" });
  if (result.error) return fail(`cannot run curl: ${systemError(result.error)}`);
  if (result.status !== 0) {
    console.error(`tsn report: failed to submit report: ${result.stderr?.trim() ?? ""}`);
    return 1;
  }
  console.log(result.stdout?.trim() ?? "");
  return 0;
}
