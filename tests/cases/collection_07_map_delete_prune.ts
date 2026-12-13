// Test Map.delete cleaning up expired sessions: delete while iterating, count the remainder and re-register.
const sessions = new Map<string, number>();
sessions.set("sess-a", 120);
sessions.set("sess-b", 280);
sessions.set("sess-c", 340);
sessions.set("sess-d", 90);
sessions.set("sess-e", 510);
sessions.set("sess-f", 299);
sessions.set("sess-g", 301);
sessions.set("sess-h", 640);

const cutoff = 300;
let removed = 0;
for (const [id, lastSeen] of sessions) {
  if (lastSeen < cutoff) {
    sessions.delete(id);
    removed++;
  }
}
console.log("removed " + removed + " size " + sessions.size);
console.log("has a " + sessions.has("sess-a") + " has c " + sessions.has("sess-c"));
console.log("delete missing " + sessions.delete("sess-z"));

const old = sessions.get("sess-b");
console.log("old b " + old);

sessions.set("sess-i", 700);
sessions.set("sess-a", 720);
sessions.set("sess-c", 760);

const active: string[] = [];
let totalSeen = 0;
for (const [id, lastSeen] of sessions) {
  active.push(id);
  totalSeen += lastSeen;
}
console.log("active " + active.join(","));
console.log("size " + sessions.size + " total " + totalSeen);
console.log("first " + active[0] + " last " + active[active.length - 1]);
console.log("c " + sessions.get("sess-c") + " g " + sessions.get("sess-g"));

sessions.delete("sess-g");
sessions.delete("sess-g");
console.log("final " + sessions.size + " has g " + sessions.has("sess-g"));
