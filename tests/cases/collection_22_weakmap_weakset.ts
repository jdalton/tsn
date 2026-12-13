// Test WeakMap / WeakSet: attach extra information to objects and mark processed objects, with read/write results matching ordinary usage.
interface Session { id: number; user: string }

const visits = new WeakMap<Session, number>();
const flagged = new WeakSet<Session>();
const sessions: Session[] = [];
for (let i = 0; i < 6; i++) sessions.push({ id: i, user: "u" + (i % 3) });

function touch(s: Session): number {
  const n = (visits.get(s) ?? 0) + 1;
  visits.set(s, n);
  if (n >= 3) flagged.add(s);
  return n;
}

let total = 0;
for (let round = 0; round < 4; round++) {
  for (const s of sessions) {
    if ((s.id + round) % 2 === 0) total += touch(s);
  }
}
let line = "";
for (const s of sessions) line += s.id + ":" + (visits.get(s) ?? 0) + (flagged.has(s) ? "!" : "") + " ";
console.log(line.trim(), "total", total);

const stranger: Session = { id: 0, user: "u0" };
console.log("stranger", visits.has(stranger), visits.get(stranger) === undefined, flagged.has(stranger));
console.log("delete", visits.delete(sessions[0]), visits.has(sessions[0]), visits.delete(sessions[0]), flagged.delete(sessions[2]), flagged.has(sessions[2]));
