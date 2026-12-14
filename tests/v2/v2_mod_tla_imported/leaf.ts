// Leaf module with top-level await via timer + live mutable exported binding
export const order: string[] = [];
order.push("leaf:start");

export const leafValue: number = await new Promise<number>((resolve) => {
  setTimeout(() => {
    order.push("leaf:resolved");
    resolve(21);
  }, 5);
});

export let liveCount = 100;
export function bumpLive(delta: number): number {
  liveCount += delta;
  return liveCount;
}

order.push("leaf:done");
