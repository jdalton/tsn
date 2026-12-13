// Middleware module: each named-exported handler is one link in the chain; returning null lets it through, and returning text states the interception reason.
import type { RequestContext } from "./context.ts";
import { isPrivileged } from "./context.ts";

export interface Middleware {
  name: string;
  handle(ctx: RequestContext): string | null;
}

export function auth(ctx: RequestContext): string | null {
  if (ctx.token.length === 0) return "缺少令牌";
  if (ctx.token === "expired-token") return "令牌已过期";
  return null;
}

export function rateLimit(ctx: RequestContext): string | null {
  if (ctx.ip.startsWith("10.0.0.") && ctx.id % 3 === 0) return "触发限流";
  return null;
}

export function permission(ctx: RequestContext): string | null {
  if (ctx.path.startsWith("/admin") && !isPrivileged(ctx)) return "无管理权限";
  return null;
}

export function tracing(ctx: RequestContext): string | null {
  ctx.tags.push("trace-" + ctx.id);
  return null;
}

export const authMiddleware: Middleware = { name: "auth", handle: auth };
export const rateLimitMiddleware: Middleware = { name: "rate-limit", handle: rateLimit };
export const permissionMiddleware: Middleware = { name: "permission", handle: permission };
export const tracingMiddleware: Middleware = { name: "tracing", handle: tracing };
