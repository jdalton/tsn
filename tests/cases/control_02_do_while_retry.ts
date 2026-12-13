// Test do-while executing at least once, retry limit and accumulated backoff cost, and continue jumping to the condition check.
function backoff(tryNo: number): number {
  return 5 * tryNo + (tryNo % 3);
}

let tries = 0;
let spent = 0;
let state = 0;
let trace = "";
do {
  tries++;
  const cost = backoff(tries);
  spent += cost;
  state = (state * 7 + 3) % 11;
  trace += state + "/" + cost + ";";
  if (state % 2 === 0) {
    continue;
  }
  spent += 1;
} while (state !== 0 && tries < 6);
console.log("tries", tries, "state", state, "spent", spent);
console.log("trace", trace);

let scans = 0;
let ready = false;
do {
  scans++;
  ready = scans * 3 >= 10;
} while (!ready);
console.log("scans", scans, "ready", ready);

let guard = 0;
let stopped = false;
do {
  guard++;
  if (guard === 2) {
    stopped = true;
    break;
  }
} while (guard < 10);
console.log("guard", guard, "stopped", stopped);

let first = 0;
do {
  first++;
} while (first < 0);
console.log("first", first);
