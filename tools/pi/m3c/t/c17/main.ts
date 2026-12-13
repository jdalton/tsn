// Replacing an instance's [Symbol.asyncIterator] method with a wrapping async generator: the old method is read off the instance and
// bound to it, a plain object { [Symbol.asyncIterator]: fn } is iterated by for await, and the instance (viewed with another item type)
// is then iterated through the replacement.
class Feed<Item> {
  private iterator: () => AsyncIterator<Item>;
  constructor(iterator: () => AsyncIterator<Item>) {
    this.iterator = iterator;
  }
  [Symbol.asyncIterator](): AsyncIterator<Item> {
    return this.iterator();
  }
}

type Wire = { id: number; reason?: string | null };
type Clean = { id: number; reason: string | null };

function normalize(feed: Feed<Wire>): Feed<Clean> {
  const iterator = feed[Symbol.asyncIterator].bind(feed);
  feed[Symbol.asyncIterator] = async function* normalized() {
    const source = { [Symbol.asyncIterator]: iterator };
    for await (const w of source) {
      yield { id: w.id, reason: w.reason ?? null };
    }
  };
  return feed as unknown as Feed<Clean>;
}

async function* wire(): AsyncGenerator<Wire> {
  yield { id: 1 };
  yield { id: 2, reason: "stop" };
}

async function main() {
  const plain = new Feed<Wire>(wire);
  for await (const w of plain) console.log("plain", w.id, w.reason);
  const f = normalize(new Feed<Wire>(wire));
  for await (const c of f) console.log("clean", c.id, c.reason);
}
main();
