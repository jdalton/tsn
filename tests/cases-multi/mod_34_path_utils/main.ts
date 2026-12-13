// Tests cross-file path utilities: path_utils does split/join/normalize, routes stores templates, router matches, and main prints the match results.
import { normalizePath, parentPath, splitPath } from "./path_utils.ts";
import { ROUTES, routeCountByMethod } from "./routes.ts";
import type { MatchResult } from "./router.ts";
import { allowedRoles, describeMatch, matchPath } from "./router.ts";

const rawPaths: string[] = [
  "/api//orders",
  "/api/orders/42",
  "/api/./orders/42/items",
  "/api/users/7/profile",
  "/api/../api/users/9",
  "/health",
  "/api/orders/42?full=true",
  "/api/users/../../etc/passwd",
];

console.log("=== 路径与路由 ===");
console.log("路由总数 " + ROUTES.length + " GET " + routeCountByMethod("GET") + " POST " + routeCountByMethod("POST"));

console.log("-- 归一化 --");
for (const raw of rawPaths) {
  const normalized = normalizePath(raw);
  const parent = parentPath(raw);
  console.log(raw + " => " + (normalized === null ? "越界" : normalized) + " 父级 " + (parent === null ? "无" : parent));
}

console.log("-- 匹配 --");
const requests: Array<[string, string, string]> = [
  ["GET", "/api//orders", "user"],
  ["GET", "/api/orders/42", "user"],
  ["POST", "/api/./orders/42/items", "user"],
  ["GET", "/api/users/7/profile", "guest"],
  ["DELETE", "/api/users/9", "admin"],
  ["DELETE", "/api/users/9", "user"],
  ["GET", "/health", "guest"],
  ["GET", "/api/users/../../etc/passwd", "admin"],
];

let hits = 0;
let misses = 0;
let denied = 0;
for (const [method, path, role] of requests) {
  const result: MatchResult | null = matchPath(method, path);
  if (result === null) {
    misses += 1;
    console.log("[无路由] " + method + " " + path);
    continue;
  }
  hits += 1;
  const verdict = allowedRoles(result, role) ? "放行" : "拒绝";
  if (verdict === "拒绝") denied += 1;
  console.log("[" + verdict + "] " + method + " " + path + " -> " + describeMatch(result) + " 角色 " + role);
}

console.log("----------");
console.log("命中 " + hits + " 未命中 " + misses + " 拒绝 " + denied);

const pieces = splitPath("/a/b/c/d");
console.log("分段 " + pieces.join("|") + " 段数 " + pieces.length);
console.log("越界归一化 " + normalizePath("../../a"));
