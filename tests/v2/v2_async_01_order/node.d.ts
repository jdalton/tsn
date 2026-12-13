// the part of @types/node the test uses (the v2 tests run without node_modules)
declare var process: { nextTick(cb: (...args: any[]) => void, ...args: any[]): void };
declare function setImmediate(cb: (...args: any[]) => void, ...args: any[]): unknown;
