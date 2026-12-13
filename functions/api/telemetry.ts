// Cloudflare Pages Function: POST https://tsn.build/api/telemetry
// Accepts strictly schema-validated anonymous compiler health telemetry from the
// `tsn` CLI, coalesces events into NDJSON batches (up to 25 rows or 1.5 s per
// isolate) to protect upstream ingest capacity, and appends to ScopeDB.
// Never logs or stores IPs, headers, source code, file paths, package names,
// or user code patterns.
//
// Required Cloudflare Pages Environment Secrets (never committed to git):
//   SCOPEDB_ENDPOINT  e.g. https://<workspace-endpoint>
//   SCOPEDB_API_KEY   ScopeDB workspace API key (Bearer token)
// Optional overrides:
//   SCOPEDB_DATABASE  (default: "scopedb")
//   SCOPEDB_SCHEMA    (default: "public")
//   SCOPEDB_TABLE     (default: "tsn_telemetry")

interface Env {
  SCOPEDB_ENDPOINT?: string;
  SCOPEDB_API_KEY?: string;
  SCOPEDB_DATABASE?: string;
  SCOPEDB_SCHEMA?: string;
  SCOPEDB_TABLE?: string;
}

const VALID_OS = new Set(["linux", "darwin", "windows", "other"]);
const VALID_ARCH = new Set(["x86_64", "aarch64", "other"]);
const VALID_CMD = new Set(["run", "build", "check", "explain"]);
const VALID_OUTCOME = new Set(["ok", "type_err", "unsupported", "cc_err", "ice", "other_err"]);
const VALID_LIB = new Set(["icu", "icuseg", "net", "sqlite", "http", "zlib", "ossl", "wasm"]);

const RE_VERSION = /^[0-9]+\.[0-9]+\.[0-9]+([A-Za-z0-9._-]{0,24})?$/;
const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const RE_DIAG = /^(TSN[0-9]{4}|TS[0-9]{4,5}|TSN2[A-Z0-9_]{1,12})$/;
const RE_ICE_LOC = /^src\/[a-zA-Z0-9_./-]{1,64}:[0-9]{1,6}$/;
const RE_IDENT = /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/;

const MAX_BODY_BYTES = 2048;
const BATCH_MAX_ROWS = 25;
const BATCH_MAX_BYTES = 24_576;
const BATCH_WINDOW_MS = 1500;

let pendingRows: string[] = [];
let pendingBytes = 0;
let flushScheduled = false;

async function flushBatch(env: Env): Promise<void> {
  if (pendingRows.length === 0) return;
  const lines = pendingRows;
  pendingRows = [];
  pendingBytes = 0;

  const endpoint = (env.SCOPEDB_ENDPOINT || "").replace(/\/+$/, "");
  const apiKey = env.SCOPEDB_API_KEY || "";
  if (!endpoint || !apiKey) return;

  const db = env.SCOPEDB_DATABASE && RE_IDENT.test(env.SCOPEDB_DATABASE) ? env.SCOPEDB_DATABASE : "scopedb";
  const schema = env.SCOPEDB_SCHEMA && RE_IDENT.test(env.SCOPEDB_SCHEMA) ? env.SCOPEDB_SCHEMA : "public";
  const table = env.SCOPEDB_TABLE && RE_IDENT.test(env.SCOPEDB_TABLE) ? env.SCOPEDB_TABLE : "tsn_telemetry";
  const ingestUrl = `${endpoint}/v1/catalog/databases/${db}/schemas/${schema}/tables/${table}/ingest`;
  const ndjson = `${lines.join("\n")}\n`;

  try {
    await fetch(ingestUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/x-ndjson",
      },
      body: ndjson,
    });
  } catch {
    // Silently swallow upstream errors; telemetry must never affect callers.
  }
}

export async function onRequestPost(context: {
  request: Request;
  env: Env;
  waitUntil(p: Promise<unknown>): void;
}): Promise<Response> {
  const { request, env } = context;

  let raw: string;
  try {
    const buf = await request.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > MAX_BODY_BYTES) {
      return new Response(null, { status: 204 });
    }
    raw = new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    return new Response(null, { status: 204 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return new Response(null, { status: 204 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 204 });
  }

  const v = typeof body.v === "string" && RE_VERSION.test(body.v) ? body.v : "0.0.0";
  const os = typeof body.os === "string" && VALID_OS.has(body.os) ? body.os : "other";
  const arch = typeof body.arch === "string" && VALID_ARCH.has(body.arch) ? body.arch : "other";
  const cmd = typeof body.cmd === "string" && VALID_CMD.has(body.cmd) ? body.cmd : null;
  if (!cmd) {
    return new Response(null, { status: 204 });
  }
  const ok = typeof body.ok === "boolean" ? body.ok : false;
  const msRaw = typeof body.ms === "number" && Number.isFinite(body.ms) ? Math.round(body.ms) : 0;
  const ms = Math.max(0, Math.min(3_600_000, msRaw));
  const cid = typeof body.cid === "string" && RE_UUID.test(body.cid) ? body.cid : "";
  const outcome =
    typeof body.outcome === "string" && VALID_OUTCOME.has(body.outcome)
      ? body.outcome
      : ok
        ? "ok"
        : "other_err";

  const diags: string[] = [];
  if (Array.isArray(body.diags)) {
    for (const item of body.diags) {
      if (typeof item === "string" && RE_DIAG.test(item) && !diags.includes(item)) {
        diags.push(item);
        if (diags.length >= 16) break;
      }
    }
  }

  const libs: string[] = [];
  if (Array.isArray(body.libs)) {
    for (const item of body.libs) {
      if (typeof item === "string" && VALID_LIB.has(item) && !libs.includes(item)) {
        libs.push(item);
        if (libs.length >= 12) break;
      }
    }
  }

  const extra: Record<string, unknown> = { outcome };
  if (diags.length > 0) extra.diags = diags;
  if (libs.length > 0) extra.libs = libs;
  if (typeof body.cache_hit === "boolean") extra.cache_hit = body.cache_hit;
  if (typeof body.ci === "boolean") extra.ci = body.ci;
  if (typeof body.ice_loc === "string" && RE_ICE_LOC.test(body.ice_loc)) {
    extra.ice_loc = body.ice_loc;
  }
  if (typeof body.opt_hit_pct === "number" && Number.isFinite(body.opt_hit_pct)) {
    extra.opt_hit_pct = Math.max(0, Math.min(100, Math.round(body.opt_hit_pct)));
  }

  const rowLine = JSON.stringify({
    time: new Date().toISOString(),
    v,
    os,
    arch,
    cmd,
    ok,
    ms,
    cid,
    var: extra,
  });

  pendingRows.push(rowLine);
  pendingBytes += rowLine.length + 1;

  if (pendingRows.length >= BATCH_MAX_ROWS || pendingBytes >= BATCH_MAX_BYTES) {
    context.waitUntil(flushBatch(env));
  } else if (!flushScheduled) {
    flushScheduled = true;
    context.waitUntil(
      new Promise<void>((resolve) => setTimeout(resolve, BATCH_WINDOW_MS))
        .then(() => {
          flushScheduled = false;
          return flushBatch(env);
        })
        .catch(() => {
          flushScheduled = false;
        }),
    );
  }

  return new Response(null, { status: 204 });
}

export async function onRequestGet(): Promise<Response> {
  return new Response(
    JSON.stringify({
      ok: true,
      docs: "https://tsn.build/#telemetry",
      opt_out: ["TSN_NO_TELEMETRY=1", "DO_NOT_TRACK=1"],
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    },
  );
}
