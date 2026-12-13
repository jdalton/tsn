// Test pop taking elements from the end: settle a task stack last-in-first-out, and verify the pop order and the remaining prefix.
interface Task { id: number; cost: number }

const stack: Task[] = [];
for (let i = 0; i < 12; i++) {
  stack.push({ id: i + 1, cost: 15 + ((i * 13) % 40) });
}

const order: number[] = [];
let spent = 0;
while (stack.length > 0) {
  const t = stack.pop();
  if (t === undefined) break;
  order.push(t.id);
  spent += t.cost;
}
const empty = stack.pop();

const half: number[] = [];
for (let i = 0; i < 10; i++) half.push(i * i);
const removed: number[] = [];
while (half.length > 5) {
  const v = half.pop();
  if (v === undefined) break;
  removed.push(v);
}
let keptSum = 0;
for (const v of half) keptSum += v;
let removedSum = 0;
for (const v of removed) removedSum += v;

console.log("processed", order.length, "spent", spent, "left", stack.length);
console.log("firstOut", order[0], "lastOut", order[order.length - 1]);
console.log("poppedEmpty", empty === undefined);
console.log("kept", half.length, keptSum, "removed", removed.length, removedSum);
console.log("keptTail", half[half.length - 1], "removedFirst", removed[removed.length - 1]);
