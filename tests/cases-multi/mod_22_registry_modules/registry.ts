// Registry module: maintains a mapping from processor names to functions, and provides registration, lookup, name snapshots and counting.
export type Handler = (input: string) => string;

export interface HandlerInfo {
  name: string;
  label: string;
  run: Handler;
}

const table: Record<string, HandlerInfo> = {};
const order: string[] = [];

console.log("registry 建立空表");

export function registerHandler(name: string, label: string, run: Handler): void {
  if (table[name] !== undefined) {
    throw new Error("处理器重名: " + name);
  }
  table[name] = { name: name, label: label, run: run };
  order.push(name);
}

export function lookupHandler(name: string): HandlerInfo | undefined {
  return table[name];
}

export function handlerNames(): string[] {
  return order.slice();
}

export function handlerCount(): number {
  return order.length;
}
