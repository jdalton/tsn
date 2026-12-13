// The global console used as a value of an object type of console methods (the openai SDK's `options.logger ?? console` into
// `type Logger = { error; warn; info; debug }`): log/info/debug print like console.log, warn/error like console.error; the same object each time.
type LogFn = (message: string, ...rest: unknown[]) => void;
type Logger = { error: LogFn; warn: LogFn; info: LogFn; debug: LogFn };
function use(l: Logger | undefined): Logger {
  return l ?? console;
}
const a = use(undefined);
const b = use(undefined);
a.info("info", 1, true);
a.debug("debug", "x");
a.warn("warn", 2);
a.error("error");
console.log(a === b);
const mine: Logger = { error: (m) => console.log("E", m), warn: (m) => console.log("W", m), info: (m) => console.log("I", m), debug: (m) => console.log("D", m) };
use(mine).warn("custom");
