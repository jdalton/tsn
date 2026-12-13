// Base config module: the single definition point for common config such as app name, environment and page size; prints an initialization once at the top level.
export const APP_NAME = "订单中心";
export const ENV: string = "staging";
export const PAGE_SIZE = 50;

console.log("[init] 基础配置模块");

export function baseSummary(): string {
  return APP_NAME + "/" + ENV + "/每页 " + PAGE_SIZE + " 条";
}

export function isProduction(): boolean {
  return ENV === "production";
}

export function pageCount(total: number): number {
  if (total <= 0) return 0;
  return Math.floor((total + PAGE_SIZE - 1) / PAGE_SIZE);
}
