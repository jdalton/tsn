// commander (lib/npm/commander.ts stub vs the real package 12.1.0): a CLI shaped like demo-daemon's (subcommands with
// <required> / [optional] arguments, boolean / value / --no-* / short options, a custom option parser with the previous value,
// hidden commands, nested command groups, async actions), then help, version and the error paths through exitOverride.
import { Command, CommanderError } from "commander";

const out: string[] = [];
// demo-daemon's wrapper: the action gets `(...args: A) => Promise<void>` with A inferred as the handler's parameter tuple
class CliExit extends Error {
  exitCode: number;
  constructor(exitCode: number) {
    super("exit");
    this.exitCode = exitCode;
  }
}
function withCliExit<A extends unknown[]>(fn: (...args: A) => Promise<void>) {
  return async (...args: A) => {
    try {
      await fn(...args);
    } catch (err) {
      if (err instanceof CliExit) {
        out.push(`cli-exit ${err.exitCode}`);
        return;
      }
      throw err;
    }
  };
}
function make(): Command {
  const program = new Command();
  program
    .name("demo-daemon")
    .description("Run Demo agents on this machine.")
    .version("1.2.3")
    .exitOverride()
    .configureOutput({ writeOut: (s) => out.push("OUT " + s), writeErr: (s) => out.push("ERR " + s) });
  program
    .command("attach")
    .argument("<serverSlug>", "the server to attach to")
    .description("Connect this machine to one Demo server.")
    .option("--server-url <url>", "Demo API base URL")
    .option("--no-start", "connect without starting")
    .option("-y, --yes", "skip the confirmation prompt")
    .option("--pair <id>", "pairing id")
    .action(async (serverSlug: string, opts: { serverUrl?: string; start?: boolean; yes?: boolean; pair?: string }) => {
      await Promise.resolve();
      out.push(`attach ${serverSlug} url=${opts.serverUrl ?? "-"} start=${opts.start} yes=${opts.yes ?? false} pair=${opts.pair ?? "-"}`);
    });
  program
    .command("logs")
    .argument("[serverSlug]", "server (optional)")
    .option("--lines <n>", "trailing lines", (v) => Number.parseInt(v, 10))
    .option("--dir <d>", "repeatable", (value: string, prev: string[] | undefined) => [...(prev ?? []), value])
    .action((serverSlug: string | undefined, opts: { lines?: number; dir?: string[] }) => {
      out.push(`logs ${serverSlug ?? "(none)"} lines=${opts.lines ?? "-"} dirs=${(opts.dir ?? []).join("+")}`);
    });
  program
    .command("__run", { hidden: true })
    .argument("<serverId>", "server id")
    .action(withCliExit(async (serverId: string) => {
      out.push(`run ${serverId}`);
      if (serverId === "bad") throw new CliExit(3);
    }));
  const runners = program.command("runners").description("Advanced tools.");
  runners
    .command("stop")
    .argument("<agentId>", "id of the agent")
    .argument("[serverSlug]", "server")
    .description("Stop an agent.")
    .action(withCliExit(async (agentId: string, serverSlug: string | undefined) => {
      out.push(`runners stop ${agentId} ${serverSlug ?? "(none)"}`);
    }));
  return program;
}

async function run(args: string[]): Promise<void> {
  out.length = 0;
  try {
    await make().parseAsync(["node", "demo-daemon", ...args]);
  } catch (e) {
    if (e instanceof CommanderError) out.push(`exit ${e.exitCode} ${e.code}`);
    else throw e;
  }
  console.log(`$ ${args.join(" ")}\n${out.join("|")}`);
}

await run(["attach", "acme", "--server-url", "https://x.test", "-y"]);
await run(["attach", "acme", "--no-start", "--pair=p1"]);
await run(["logs", "--lines", "20", "--dir", "a", "--dir", "b"]);
await run(["logs", "acme"]);
await run(["__run", "srv-123"]);
await run(["__run", "bad"]);
await run(["runners", "stop", "ag1"]);
await run(["--version"]);
await run(["--help"]);
await run(["attach", "--help"]);
await run(["runners"]);
await run(["atach", "x"]);
await run(["attach"]);
await run(["attach", "acme", "--sever-url", "u"]);
await run(["logs", "--lines"]);
