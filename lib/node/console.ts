// node:console (v2 built-in module): the global console's methods under the module's names. new Console(stdout, stderr)
// (a console over other streams) is not supported yet.
declare function __tsn2_unsupported(what: string): never;

const c = console as unknown as Record<string, (...args: unknown[]) => unknown>;
export const log = c.log, info = c.info, debug = c.debug, warn = c.warn, error = c.error, dir = c.dir, time = c.time;
export const timeEnd = c.timeEnd, timeLog = c.timeLog, trace = c.trace, assert = c.assert, clear = c.clear, count = c.count;
export const countReset = c.countReset, group = c.group, groupEnd = c.groupEnd, table = c.table, dirxml = c.dirxml;
export const groupCollapsed = c.groupCollapsed;
export class Console {
  constructor(...args: unknown[]) {
    __tsn2_unsupported("console.Console (a console over other streams)");
  }
}
export const profile = (...args: unknown[]): void => {};
export const profileEnd = (...args: unknown[]): void => {};
export const timeStamp = (...args: unknown[]): void => {};
export function context(name?: string): never {
  __tsn2_unsupported("console.context");
}
export function createTask(name: string): never {
  __tsn2_unsupported("console.createTask");
}
export default {
  log, info, debug, warn, error, dir, time, timeEnd, timeLog, trace, assert, clear, count, countReset, group, groupEnd, table, dirxml,
  groupCollapsed, Console, profile, profileEnd, timeStamp, context, createTask,
};
