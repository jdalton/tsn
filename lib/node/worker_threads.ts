// node:worker_threads (v2 built-in module): Node 24's names, as seen from the main thread (isMainThread, parentPort null,
// workerData null, threadId 0, environment data). Workers and message ports need threads with their own heaps, which the
// v2 runtime does not have: constructing them says not supported.
import { EventEmitter } from "./events.ts";

declare function __tsn2_unsupported(what: string): never;

export const isInternalThread = false;
export const isMainThread = true;
import { MessagePort, MessageChannel } from "./internal/messaging.ts";
import { uncloneable } from "./internal/structured_clone.ts";
export { MessagePort, MessageChannel };
export class BroadcastChannel {
  constructor(name: unknown) {
    __tsn2_unsupported("worker_threads.BroadcastChannel");
  }
}
export function markAsUncloneable(obj: unknown): void {
  if ((typeof obj === "object" && obj !== null) || typeof obj === "function") uncloneable.add(obj as object);
}
const untransferable = new WeakSet<object>();
export function markAsUntransferable(obj: unknown): void {
  if ((typeof obj === "object" && obj !== null) || typeof obj === "function") untransferable.add(obj as object);
}
export function isMarkedAsUntransferable(obj: unknown): boolean {
  if ((typeof obj === "object" && obj !== null) || typeof obj === "function") return untransferable.has(obj as object);
  return false;
}
export function moveMessagePortToContext(port: unknown, context: unknown): never {
  __tsn2_unsupported("worker_threads.moveMessagePortToContext");
}
export function receiveMessageOnPort(port: unknown): never {
  __tsn2_unsupported("worker_threads.receiveMessageOnPort");
}
export const resourceLimits = {};
export function postMessageToThread(threadId: number, value: unknown, transferList?: unknown, timeout?: number): never {
  __tsn2_unsupported("worker_threads.postMessageToThread");
}
export const threadId = 0;
export const threadName = "";
export const SHARE_ENV = Symbol("nodejs.worker_threads.SHARE_ENV");
export class Worker extends EventEmitter {
  constructor(filename: unknown, options?: unknown) {
    super();
    __tsn2_unsupported("worker_threads.Worker");
  }
}
export const parentPort: MessagePort | null = null;
export const workerData: unknown = null;
const environmentData = new Map<unknown, unknown>();
export function setEnvironmentData(key: unknown, value?: unknown): void {
  if (value === undefined) environmentData.delete(key);
  else environmentData.set(key, value);
}
export function getEnvironmentData(key: unknown): unknown {
  return environmentData.get(key);
}
export const locks = {
  request(...args: unknown[]): never {
    __tsn2_unsupported("worker_threads.locks.request");
  },
  query(): never {
    __tsn2_unsupported("worker_threads.locks.query");
  },
};
export default {
  isInternalThread, isMainThread, MessagePort, MessageChannel, markAsUncloneable, markAsUntransferable, isMarkedAsUntransferable,
  moveMessagePortToContext, receiveMessageOnPort, resourceLimits, postMessageToThread, threadId, threadName, SHARE_ENV, Worker,
  parentPort, workerData, BroadcastChannel, setEnvironmentData, getEnvironmentData, locks,
};
