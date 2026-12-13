type LogFn = (message: string, ...rest: unknown[]) => void;
export type Logger = { error: LogFn; warn: LogFn };
export const calls: string[] = [];
function noop() {}
function record(message: string, ...rest: unknown[]) {
  calls.push(`${message}:${rest.length}`);
}
export const noopLogger: Logger = { error: noop, warn: noop };
export function loggerFor(level: string): Logger {
  return level === "off" ? noopLogger : { error: record, warn: record };
}
