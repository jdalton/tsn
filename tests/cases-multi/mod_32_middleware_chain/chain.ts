// Chain module: composes the middleware in a fixed order, runs up to the first interceptor, and returns the names of the middleware actually passed through.
import type { ChainResult, RequestContext } from "./context.ts";
import type { Middleware } from "./middleware.ts";
import {
  authMiddleware,
  permissionMiddleware,
  rateLimitMiddleware,
  tracingMiddleware,
} from "./middleware.ts";

export const DEFAULT_CHAIN: Middleware[] = [
  tracingMiddleware,
  authMiddleware,
  rateLimitMiddleware,
  permissionMiddleware,
];

export function runChain(ctx: RequestContext, chain: Middleware[]): ChainResult {
  const passed: string[] = [];
  for (const layer of chain) {
    passed.push(layer.name);
    const reason = layer.handle(ctx);
    if (reason !== null) {
      return { requestId: ctx.id, passed, blockedBy: layer.name + ":" + reason, status: 403 };
    }
  }
  return { requestId: ctx.id, passed, blockedBy: "", status: 200 };
}

export function chainNames(chain: Middleware[]): string {
  const names: string[] = [];
  for (const layer of chain) {
    names.push(layer.name);
  }
  return names.join(" > ");
}

export function runOnce(ctx: RequestContext): ChainResult {
  return runChain(ctx, DEFAULT_CHAIN);
}
