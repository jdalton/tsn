// Passing Promise.resolve(x) to a wider Promise type (Promise<string> -> Promise<string | null>):
// Build it directly as the desired type (the value is first converted to the wider representation), without converting between the two Promise types (mini-agent's line-queue next() is written this way)
class Queue {
  private items: string[] = [];
  private waiter: ((v: string | null) => void) | null = null;
  private closed = false;

  push(s: string): void {
    const w = this.waiter;
    if (w !== null) {
      this.waiter = null;
      w(s);
    } else this.items.push(s);
  }

  close(): void {
    this.closed = true;
    const w = this.waiter;
    if (w !== null) {
      this.waiter = null;
      w(null);
    }
  }

  next(): Promise<string | null> {
    const s = this.items.shift();
    if (s !== undefined) return Promise.resolve(s);
    if (this.closed) return Promise.resolve(null);
    return new Promise((resolve) => {
      this.waiter = resolve;
    });
  }
}

function lookup(n: number): Promise<number | undefined> {
  return n > 0 ? Promise.resolve(n * 2) : Promise.resolve(undefined);
}

async function main(): Promise<void> {
  const q = new Queue();
  q.push("a");
  q.push("b");
  console.log(await q.next(), await q.next());
  setTimeout(() => q.push("late"), 2);
  console.log(await q.next());
  setTimeout(() => q.close(), 2);
  console.log(await q.next(), await q.next());
  console.log(await lookup(3), await lookup(0));
  const p: Promise<string | undefined> = Promise.resolve("x");
  console.log(await p);
}
main();

// One branch of a conditional expression is already the desired type
function pick(flag: boolean, other: string | null): Promise<string | null> {
  return flag ? Promise.resolve("yes") : Promise.resolve(other);
}
pick(true, null).then((v) => console.log("pick", v));
pick(false, null).then((v) => console.log("pick", v));
pick(false, "o").then((v) => console.log("pick", v));
