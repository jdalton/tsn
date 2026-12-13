// Test errors propagating up the call chain: the inner throws, the middle does not catch but only does finally cleanup, and the outer catches and tallies.
let cleanups = 0;
let caught = 0;
let ok = 0;
let total = 0;
let firstMessage = "";
let lastMessage = "";

function inner(id: number, fail: boolean): number {
  if (fail) {
    throw new Error("inner failure id=" + id);
  }
  return id * 2;
}

function middle(id: number, fail: boolean): number {
  try {
    return inner(id, fail) + 1;
  } finally {
    cleanups++;
  }
}

function outer(id: number, fail: boolean): number {
  try {
    return middle(id, fail) + 1;
  } finally {
    cleanups++;
  }
}

for (let i = 0; i < 20; i++) {
  const fail = i % 4 === 0 || i === 7;
  try {
    total += outer(i, fail);
    ok++;
  } catch (e) {
    caught++;
    const msg = e instanceof Error ? e.message : String(e);
    if (firstMessage === "") firstMessage = msg;
    lastMessage = msg;
    console.log("caught at outer", i, msg);
  }
}

console.log("total", total, "ok", ok, "caught", caught);
console.log("firstMessage", firstMessage);
console.log("lastMessage", lastMessage, "cleanups", cleanups);
console.log("expectedCleanups", (ok + caught) * 2, "cleanupMatches", cleanups === (ok + caught) * 2);
console.log("allHandled", ok + caught === 20);
