// Test numeric keys in Map: aggregate by user ID and status code, and verify that numeric and string keys are not merged.
interface Event {
  userId: number;
  status: number;
  score: number;
}

const statuses: number[] = [200, 404, 500, 201];
const events: Event[] = [];
for (let i = 0; i < 45; i++) {
  events.push({ userId: (i % 7) + 1, status: statuses[i % statuses.length], score: (i * 11) % 20 });
}

const byUser = new Map<number, number>();
const byStatus = new Map<number, number>();
for (const event of events) {
  byUser.set(event.userId, (byUser.get(event.userId) ?? 0) + event.score);
  byStatus.set(event.status, (byStatus.get(event.status) ?? 0) + 1);
}

const userIds: number[] = [];
for (const id of byUser.keys()) {
  userIds.push(id);
}
userIds.sort((a, b) => a - b);
console.log("users " + userIds.join(",") + " size " + byUser.size);
console.log("user1 " + byUser.get(1) + " user7 " + byUser.get(7));
console.log("user99 " + byUser.get(99) + " has7 " + byUser.has(7));

let statusTotal = 0;
for (const [status, n] of byStatus) {
  statusTotal += n;
  console.log("status " + status + " count " + n);
}
console.log("status total " + statusTotal + " distinct " + byStatus.size);

byUser.delete(3);
console.log("after delete " + byUser.size + " has3 " + byUser.has(3) + " user3 " + byUser.get(3));

const mixed = new Map<number | string, number>();
mixed.set(7, 1);
mixed.set("7", 2);
mixed.set(8, 3);
mixed.set("8", 4);
console.log("mixed size " + mixed.size + " num7 " + mixed.get(7) + " str7 " + mixed.get("7"));
