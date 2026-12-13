// A module brought in only by import() (its top-level code is an init function tsn_modinit_…) using a top-level function as a value of
// another function type (openai's internal/utils/log.ts: `const noopLogger = { error: noop, … }` with `function noop() {}` as a Logger
// function): the adapter t_…_noop was written after the init function that uses it, without a prototype (gcc: undeclared).
async function main() {
  const m = await import("./log.ts");
  m.noopLogger.error("ignored", 1, 2);
  m.loggerFor("warn").warn("w", 1);
  m.loggerFor("off").error("never");
  console.log(m.calls.join("|"));
}
main();
