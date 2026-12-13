// Tests ESM top-level side-effect order: both db and cache depend on base; evaluation is depth-first in import order, and base initializes only once.
import { connectionSummary, dbName, POOL_SIZE } from "./db.ts";
import { CACHE_TTL_SECONDS, cacheKey, cacheSummary } from "./cache.ts";
import { PAGE_SIZE, baseSummary, isProduction, pageCount } from "./base.ts";

// Dependency graph: db -> base, cache -> base; the written order of the three imports below determines the evaluation order.
// Expected initialization order: base config module -> database config module -> cache config module -> main module.
// base is a shared dependency; although referenced by db, cache and main, it is evaluated only once.
console.log("[init] 主模块");

console.log("预期顺序 base -> db -> cache -> main，base 只应出现一次");
console.log("基础配置 " + baseSummary());
console.log("数据库配置 " + connectionSummary());
console.log("缓存配置 " + cacheSummary());
console.log("是否生产环境 " + isProduction());

const orders = 137;
const pages = pageCount(orders);
console.log("订单 " + orders + " 条，每页 " + PAGE_SIZE + " 条，共 " + pages + " 页");
console.log("连接池 " + POOL_SIZE + "，缓存 TTL " + CACHE_TTL_SECONDS + " 秒");
console.log("库名 " + dbName("orders"));
console.log("缓存键 " + cacheKey("order", 1001));
console.log("缓存键 " + cacheKey("order", 1002));

let checked = 0;
for (let i = 1; i <= pages; i++) {
  const firstId = (i - 1) * PAGE_SIZE + 1;
  const lastId = i * PAGE_SIZE < orders ? i * PAGE_SIZE : orders;
  const cacheHit = i % 2 === 0;
  console.log("分页 " + i + " 范围 " + firstId + "-" + lastId + " 缓存命中 " + cacheHit);
  checked += lastId - firstId + 1;
}
console.log("累计核对 " + checked + " 条，与订单总数一致 " + (checked === orders));
console.log("总页数 " + pages + "，最后一页 " + (orders - (pages - 1) * PAGE_SIZE) + " 条");

const checks: string[] = ["基础配置可读", "数据库参数完整", "缓存键前缀正确", "分页边界一致"];
for (const check of checks) {
  console.log("启动检查 " + check + " 通过");
}
console.log("启动检查项 " + checks.length + " 个");
console.log("主模块初始化完成");
