// `console` as one arm of a conditional with no contextual type, the result being a logger object type
// (openai streaming.ts: `const logger = client ? loggerFor(client) : console`).
type LogFn = (message: string, ...rest: unknown[]) => void;
type Logger = { error: LogFn; warn: LogFn; info: LogFn; debug: LogFn };
const quiet: Logger = { error: () => {}, warn: () => {}, info: () => {}, debug: () => {} };
function loggerFor(name: string | undefined): Logger {
  return name === "quiet" ? quiet : { error: (m) => console.log("E", m), warn: (m) => console.log("W", m), info: () => {}, debug: () => {} };
}
function use(name?: string): void {
  const logger = name ? loggerFor(name) : console;
  logger.info("info", 1);
  logger.warn("warned", name ?? "-");
  const other = loggerFor(name) ?? console;
  other.error("err");
}
use();
use("quiet");
use("x");
