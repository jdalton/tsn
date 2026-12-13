// Test includes: check by tag whether a work order matches a required tag, and sum the matched combinations and priorities.
interface Ticket { id: number; tags: string[]; priority: number }

const tickets: Ticket[] = [];
const tagPool: string[] = ["vip", "refund", "new", "fraud"];
for (let i = 0; i < 18; i++) {
  const tags: string[] = [];
  tags.push(tagPool[i % 4]);
  if (i % 3 === 0 && !tags.includes("vip")) tags.push("vip");
  if (i % 5 === 0) tags.push("refund");
  tickets.push({ id: 3000 + i, tags, priority: 1 + (i % 5) });
}

let vipCount = 0;
let vipPriority = 0;
let refundCount = 0;
let bothCount = 0;
for (const t of tickets) {
  const isVip = t.tags.includes("vip");
  const isRefund = t.tags.includes("refund");
  if (isVip) {
    vipCount++;
    vipPriority += t.priority;
  }
  if (isRefund) refundCount++;
  if (isVip && isRefund) bothCount++;
}

const allowed: string[] = ["new", "vip"];
const blocked: string[] = ["fraud"];
let pass = 0;
for (const t of tickets) {
  let ok = false;
  for (const tag of t.tags) {
    if (blocked.includes(tag)) {
      ok = false;
      break;
    }
    if (allowed.includes(tag)) ok = true;
  }
  if (ok) pass++;
}

console.log("tickets", tickets.length, "vip", vipCount, "vipPriority", vipPriority);
console.log("refund", refundCount, "both", bothCount, "pass", pass);
console.log("spot", tickets[0].tags.includes("vip"), tickets[1].tags.includes("fraud"));
console.log("pool", tagPool.length, "firstTags", tickets[0].tags.join("+"));
