// Database config module: on top of the base config provides connection-pool and timeout parameters, depends on the base module evaluating first, and prints initialization at the top level.
import { APP_NAME, ENV } from "./base.ts";

export const POOL_SIZE = ENV === "production" ? 20 : 8;
export const TIMEOUT_MS = ENV === "production" ? 1500 : 3000;

console.log("[init] 数据库配置模块");

export function connectionSummary(): string {
  return "db:" + APP_NAME + "@" + ENV + " 池=" + POOL_SIZE + " 超时=" + TIMEOUT_MS + "ms";
}

export function dbName(suffix: string): string {
  return APP_NAME + "_" + ENV + "_" + suffix;
}
