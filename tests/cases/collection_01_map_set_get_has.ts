// Test basic Map read/write: count requests by interface path, and check get/has/delete/size.
interface RequestLog {
  path: string;
  status: number;
  ms: number;
}

const routes: string[] = ["/api/users", "/api/orders", "/api/health", "/api/users", "/api/search"];
const logs: RequestLog[] = [];
for (let i = 0; i < 60; i++) {
  logs.push({
    path: routes[i % routes.length],
    status: i % 9 === 0 ? 500 : 200,
    ms: (i * 17) % 90,
  });
}

const counts = new Map<string, number>();
const slow = new Map<string, number>();
for (const log of logs) {
  const prev = counts.get(log.path);
  counts.set(log.path, prev === undefined ? 1 : prev + 1);
  if (log.ms > 60) {
    const slowPrev = slow.get(log.path);
    slow.set(log.path, slowPrev === undefined ? 1 : slowPrev + 1);
  }
}

console.log("logs " + logs.length + " routes " + counts.size);
console.log("users " + counts.get("/api/users"));
console.log("health? " + counts.has("/api/health"));
console.log("orders? " + counts.has("/api/orders"));
console.log("unknown " + counts.get("/api/admin"));

const healthCount = counts.get("/api/health");
if (healthCount !== undefined) {
  console.log("health " + healthCount);
}

counts.delete("/api/health");
slow.delete("/api/missing");
console.log("after delete " + counts.size + " health? " + counts.has("/api/health"));

let total = 0;
for (const [path, n] of counts) {
  total += n;
  console.log("count " + path + " " + n);
}
console.log("total " + total + " slow routes " + slow.size);
