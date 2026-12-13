export {};
// plain object in Node: no instanceof, no methods, other fields undefined. v1 handles it with a per-class tagged representation
class CliError extends Error {
  readonly code: string | undefined;
  readonly exitCode: number;
  constructor(message: string, code?: string, exitCode = 1) {
    super(message);
    this.code = code;
    this.exitCode = exitCode;
  }
  summary(): string {
    return `${this.code}/${this.exitCode}`;
  }
}
const examples: CliError[] = [new CliError("real", "USAGE", 2), { message: "fake", code: "SERVER_5XX" } as CliError];
for (const e of examples) {
  console.log(e.message, e.code, e.exitCode, e instanceof CliError, typeof e.summary, Object.keys(e).join(","));
}
try {
  examples[1].summary();
} catch (e) {
  console.log((e as Error).constructor.name, (e as Error).message);
}
