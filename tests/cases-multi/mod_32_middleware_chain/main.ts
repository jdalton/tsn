// Tests the cross-file middleware chain: context defines the types, middleware exports a handler each, chain composes them, and main prints the middleware a request passes through.
import type { ChainResult, RequestContext } from "./context.ts";
import { describeRequest, makeRequest } from "./context.ts";
import { DEFAULT_CHAIN, chainNames, runChain } from "./chain.ts";
import { authMiddleware } from "./middleware.ts";

const requests: RequestContext[] = [
  makeRequest(1, "GET", "/api/orders", "user-token", "192.168.1.20"),
  makeRequest(2, "GET", "/api/orders", "", "192.168.1.21"),
  makeRequest(3, "POST", "/admin/users", "user-token", "192.168.1.22"),
  makeRequest(4, "POST", "/admin/users", "admin-token", "192.168.1.23"),
  makeRequest(5, "GET", "/api/profile", "expired-token", "10.0.0.5"),
  makeRequest(6, "DELETE", "/api/orders/9", "user-token", "10.0.0.6"),
  makeRequest(7, "GET", "/health", "service-token", "172.16.0.8"),
];

console.log("=== 中间件链 ===");
console.log("默认链路 " + chainNames(DEFAULT_CHAIN));

let okCount = 0;
let blockedCount = 0;
const blockedByLayer: string[] = [];

for (const request of requests) {
  const result: ChainResult = runChain(request, DEFAULT_CHAIN);
  const route = describeRequest(request);
  if (result.status === 200) {
    okCount += 1;
    console.log("[通过] " + route + " 经过 " + result.passed.join(","));
  } else {
    blockedCount += 1;
    blockedByLayer.push(result.blockedBy.split(":")[0]);
    console.log("[拦截] " + route + " 经过 " + result.passed.join(",") + " 原因 " + result.blockedBy);
  }
  console.log("       标签 " + (request.tags.length > 0 ? request.tags.join(",") : "无"));
}

console.log("----------");
console.log("通过 " + okCount + " 拦截 " + blockedCount);

const counters: Record<string, number> = {};
for (const layer of blockedByLayer) {
  counters[layer] = (counters[layer] ?? 0) + 1;
}
const layerNames: string[] = [];
for (const key of Object.keys(counters)) {
  layerNames.push(key);
}
layerNames.sort();
for (const name of layerNames) {
  console.log("拦截层 " + name + " 次数 " + counters[name]);
}

const customChain = [authMiddleware];
const customResult = runChain(requests[1], customChain);
console.log("自定义链路 " + chainNames(customChain) + " 结果 " + customResult.status);
