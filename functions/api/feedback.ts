// Cloudflare Pages Function: POST https://tsn.build/api/feedback
// Explicit, user/agent-initiated bug, unsupported-feature, and perf reports
// submitted via `tsn report`. Strictly schema-validated, size-capped (16 KiB),
// never logs or stores client IPs or headers, and appends to ScopeDB table
// `tsn_feedback` in the configured workspace.
//
// Required Cloudflare Pages Environment Secrets (never committed to git):
//   SCOPEDB_ENDPOINT        e.g. https://<workspace-endpoint>
//   SCOPEDB_API_KEY         ScopeDB workspace API key (Bearer token)
// Optional overrides:
//   SCOPEDB_DATABASE        (default: "scopedb")
//   SCOPEDB_SCHEMA          (default: "public")
//   SCOPEDB_FEEDBACK_TABLE  (default: "tsn_feedback")

interface Env {
  SCOPEDB_ENDPOINT?: string;
  SCOPEDB_API_KEY?: string;
  SCOPEDB_DATABASE?: string;
  SCOPEDB_SCHEMA?: string;
  SCOPEDB_FEEDBACK_TABLE?: string;
}

const VALID_CAT = new Set(["bug", "unsupported", "perf", "other"]);
const VALID_OS = new Set(["linux", "darwin", "windows", "other"]);
const VALID_ARCH = new Set(["x86_64", "aarch64", "other"]);
const RE_VERSION = /^[0-9]+\.[0-9]+\.[0-9]+([A-Za-z0-9._-]{0,24})?$/;
const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const RE_CODE = /^[A-Za-z0-9_.-]{1,32}$/;
const RE_IDENT = /^[a-zA-Z_][a-zA-Z0-9_]{0,63}$/;

const MAX_BODY_BYTES = 16_384;

function clipStr(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return v.length > max ? v.slice(0, max) : v;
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
      return new Response(
        JSON.stringify({ ok: false, error: `payload must be 1..${MAX_BODY_BYTES} bytes` }),
        { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } },
      );
    }
    raw = new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: "invalid UTF-8 payload" }),
      { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } },
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("not an object");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: "invalid JSON object" }),
      { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } },
    );
  }

  const title = clipStr(body.title, 200).trim();
  if (!title) {
    return new Response(
      JSON.stringify({ ok: false, error: "missing required field: title" }),
      { status: 400, headers: { "Content-Type": "application/json; charset=utf-8" } },
    );
  }

  const id = crypto.randomUUID();
  const category = typeof body.category === "string" && VALID_CAT.has(body.category) ? body.category : "bug";
  const v = typeof body.v === "string" && RE_VERSION.test(body.v) ? body.v : "0.0.0";
  const os = typeof body.os === "string" && VALID_OS.has(body.os) ? body.os : "other";
  const arch = typeof body.arch === "string" && VALID_ARCH.has(body.arch) ? body.arch : "other";
  const code = typeof body.code === "string" && RE_CODE.test(body.code) ? body.code : "";
  const cid = typeof body.cid === "string" && RE_UUID.test(body.cid) ? body.cid : "";

  const extra: Record<string, unknown> = {};
  const details = clipStr(body.body, 4000).trim();
  const repro = clipStr(body.repro, 8192);
  const expected = clipStr(body.expected, 2000);
  const actual = clipStr(body.actual, 2000);
  const cc = clipStr(body.cc, 120).trim();
  if (details) extra.body = details;
  if (repro) extra.repro = repro;
  if (expected) extra.expected = expected;
  if (actual) extra.actual = actual;
  if (cc) extra.cc = cc;
  if (cid) extra.cid = cid;

  const row = {
    time: new Date().toISOString(),
    id,
    v,
    os,
    arch,
    category,
    code,
    title,
    var: extra,
  };

  const endpoint = (env.SCOPEDB_ENDPOINT || "").replace(/\/+$/, "");
  const apiKey = env.SCOPEDB_API_KEY || "";
  if (endpoint && apiKey) {
    const db = env.SCOPEDB_DATABASE && RE_IDENT.test(env.SCOPEDB_DATABASE) ? env.SCOPEDB_DATABASE : "scopedb";
    const schema = env.SCOPEDB_SCHEMA && RE_IDENT.test(env.SCOPEDB_SCHEMA) ? env.SCOPEDB_SCHEMA : "public";
    const table =
      env.SCOPEDB_FEEDBACK_TABLE && RE_IDENT.test(env.SCOPEDB_FEEDBACK_TABLE)
        ? env.SCOPEDB_FEEDBACK_TABLE
        : "tsn_feedback";
    const ingestUrl = `${endpoint}/v1/catalog/databases/${db}/schemas/${schema}/tables/${table}/ingest`;
    const ndjson = `${JSON.stringify(row)}\n`;

    context.waitUntil(
      fetch(ingestUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/x-ndjson",
        },
        body: ndjson,
      }).catch(() => {}),
    );
  }

  return new Response(
    JSON.stringify({ ok: true, id }),
    { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } },
  );
}

export async function onRequestGet(): Promise<Response> {
  return new Response(
    JSON.stringify({
      ok: true,
      usage: 'tsn report --category bug|unsupported|perf --title "short summary" [--code TSN9001] [--repro minimal.ts] [--dry-run]',
      docs: "https://tsn.build/#telemetry",
    }),
    { status: 200, headers: { "Content-Type": "application/json; charset=utf-8" } },
  );
}
