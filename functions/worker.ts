// Cloudflare Worker entrypoint for https://tsn.build
// Routes /api/telemetry and /api/feedback to the strict schema-validated
// ScopeDB ingest handlers and serves static assets from ./site.

import {
  onRequestGet as telemetryGet,
  onRequestPost as telemetryPost,
} from "./api/telemetry";
import {
  onRequestGet as feedbackGet,
  onRequestPost as feedbackPost,
} from "./api/feedback";

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

interface Env {
  ASSETS: AssetsBinding;
  SCOPEDB_ENDPOINT?: string;
  SCOPEDB_API_KEY?: string;
  SCOPEDB_DATABASE?: string;
  SCOPEDB_SCHEMA?: string;
  SCOPEDB_TABLE?: string;
  SCOPEDB_FEEDBACK_TABLE?: string;
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/telemetry" || path === "/api/telemetry/") {
      if (request.method === "POST") {
        return telemetryPost({
          request,
          env,
          waitUntil: (p) => ctx.waitUntil(p),
        });
      }
      if (request.method === "GET") {
        return telemetryGet();
      }
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { Allow: "GET, POST" },
      });
    }

    if (path === "/api/feedback" || path === "/api/feedback/") {
      if (request.method === "POST") {
        return feedbackPost({
          request,
          env,
          waitUntil: (p) => ctx.waitUntil(p),
        });
      }
      if (request.method === "GET") {
        return feedbackGet();
      }
      return new Response("Method Not Allowed", {
        status: 405,
        headers: { Allow: "GET, POST" },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
