// Intermediate module with chained top-level await depending on leaf.ts
import { leafValue, order } from "./leaf.ts";

order.push(`mid:start(${leafValue})`);

export const midValue: number = await Promise.resolve(leafValue * 2);

order.push(`mid:done(${midValue})`);
