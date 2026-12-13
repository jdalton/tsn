// Test a combined pipeline: filter large paid transactions, map to points, sort, take the top five, and build a report.
interface Txn { id: number; user: string; cents: number; status: string }
interface Scored { id: number; user: string; score: number }

const txns: Txn[] = [];
const users: string[] = ["ann", "bob", "cid", "dan"];
for (let i = 0; i < 30; i++) {
  txns.push({ id: 8000 + i, user: users[i % 4], cents: 150 + ((i * 127) % 900), status: i % 5 === 0 ? "void" : "paid" });
}

const paid = txns.filter((t) => t.status === "paid" && t.cents >= 300);
const scored: Scored[] = paid.map((t) => ({
  id: t.id,
  user: t.user,
  score: Math.floor(t.cents / 10) + (t.cents >= 800 ? 20 : 0),
}));
scored.sort((a, b) => {
  if (a.score !== b.score) return b.score - a.score;
  return a.id - b.id;
});

const top = scored.slice(0, 5);
const lines = top.map((p, i) => i + 1 + "." + p.user + ":" + p.score);
const report = lines.join("|");

const paidCents = paid.reduce((acc, t) => acc + t.cents, 0);
const topScore = top.reduce((acc, p) => acc + p.score, 0);
const voidCount = txns.filter((t) => t.status === "void").length;
const avgScore = Math.floor(scored.reduce((acc, p) => acc + p.score, 0) / scored.length);

console.log("txns", txns.length, "paid", paid.length, "void", voidCount);
console.log("paidCents", paidCents, "topScore", topScore, "avgScore", avgScore);
console.log("report", report);
console.log("leader", top[0].id, top[0].user, top[0].score);
console.log("tailScore", top[top.length - 1].score, "monotonic", top[0].score >= top[top.length - 1].score);
