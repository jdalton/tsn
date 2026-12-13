// Cache config module: also depends on the base config, providing the cache prefix and expiry; prints an initialization once at the top level.
import { APP_NAME, ENV } from "./base.ts";

export const CACHE_PREFIX = APP_NAME + ":" + ENV;
export const CACHE_TTL_SECONDS = ENV === "production" ? 600 : 60;

console.log("[init] 缓存配置模块");

export function cacheSummary(): string {
  return "cache:" + CACHE_PREFIX + " TTL=" + CACHE_TTL_SECONDS + "s";
}

export function cacheKey(kind: string, id: number): string {
  return CACHE_PREFIX + ":" + kind + ":" + id;
}
