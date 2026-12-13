// `examples: [{ args: [{ message, code, … } as CliError] }]`). Node keeps it a plain object: Object.prototype, instanceof false, the
// class's other fields read undefined, its methods absent. Real instances in the same slots keep behaving as instances.
type Code = "SEND_HELD_AS_DRAFT" | "SERVER_5XX" | "USAGE";

class CliError extends Error {
  readonly code: Code | undefined;
  readonly exitCode: number;
  readonly retryable?: boolean;
  readonly draftSaved?: boolean;
  constructor(message: string, code?: Code, exitCode = 1) {
    super(message);
    this.name = "CliError";
    this.code = code;
    this.exitCode = exitCode;
  }
  summary(): string {
    return `${this.code ?? "-"}/${this.exitCode}`;
  }
}

function render(err: CliError): string {
  const lines = [`Error: ${err.message}`];
  if (err.code) lines.push(`Code: ${err.code}`);
  lines.push(`Exit: ${err.exitCode === undefined ? "unset" : err.exitCode}`);
  if (err.retryable !== undefined) lines.push(`Retryable: ${err.retryable ? "yes" : "no"}`);
  if (err.draftSaved) lines.push("Draft saved: yes");
  lines.push(`Instance: ${err instanceof CliError} ${err instanceof Error}`);
  return lines.join("\n");
}

function isInstance(x: unknown): boolean {
  return x instanceof CliError;
}

function keysOf(o: object): string {
  return Object.keys(o).join(",");
}

interface Example { title: string; args: [CliError] }
const examples: Example[] = [
  {
    title: "held draft",
    args: [{ message: "Message held as draft.", code: "SEND_HELD_AS_DRAFT", retryable: false, draftSaved: true } as CliError],
  },
  { title: "instance", args: [new CliError("bad flag", "USAGE", 2)] },
];

for (const ex of examples) {
  console.log(`== ${ex.title}`);
  console.log(render(ex.args[0]));
  const e = ex.args[0];
  console.log(isInstance(e) ? e.summary() : `plain keys: ${keysOf(e)}`);
}

try {
  throw new CliError("thrown", "SERVER_5XX");
} catch (e) {
  if (e instanceof CliError) console.log("caught", render(e).split("\n").length, e.summary());
}

// a method of the class called on the plain object: it has none (Node: TypeError)
const plain = examples[0].args[0];
try {
  console.log(plain.summary());
} catch (e) {
  console.log("method on plain:", e instanceof TypeError, (e as Error).message);
}
