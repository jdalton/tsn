// process.emitWarning replaced by the program (pi's cli/setup.ts): later calls use the replacement (was an assignment to a C function
// constant: invalid C).
const APP_NAME = "pi";
process.emitWarning("first", "DeprecationWarning", "DEP0001");
export function setupCli(): void {
  process.title = APP_NAME;
  process.env.PI_CODING_AGENT = "true";
  process.emitWarning = (() => {}) as typeof process.emitWarning;
}
setupCli();
process.emitWarning("silenced");
console.log(process.env.PI_CODING_AGENT, process.title);
