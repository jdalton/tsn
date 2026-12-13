// Storage module: a generic async cache class and several exported async functions.
export interface Item { id: number; name: string }
export function pause(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}
export class Cache<T> {
  private slots: Map<number, T> = new Map<number, T>();
  hits = 0;
  async load(id: number, make: (id: number) => Promise<T>): Promise<T> {
    const have = this.slots.get(id);
    if (have !== undefined) {
      this.hits++;
      return have;
    }
    const made = await make(id);
    this.slots.set(id, made);
    return made;
  }
}
export async function fetchItem(id: number): Promise<Item> {
  await pause(1);
  if (id < 0) throw new RangeError("bad id " + id);
  return { id, name: "item" + id };
}
export async function* walk(ids: number[]): AsyncGenerator<Item> {
  for (const id of ids) {
    yield await fetchItem(id);
  }
}
