// Comprehensive test: extract each step's name, status, and elapsed time from a build log and aggregate them into a report.
interface Step {
  name: string;
  ok: boolean;
  seconds: number;
  warnings: number;
}

const log = `
== step: checkout ==
done in 1.2s
== step: install deps ==
warning: peer dependency missing (react@^18)
warning: deprecated package left-pad@1.3.0
done in 42s
== step: unit tests ==
FAILED after 2m 5s: 3 of 120 tests failed
== step: lint ==
warning: unused variable 'tmp' at src/a.ts:10:7
done in 800ms
`;

function toSeconds(text: string): number {
  let total = 0;
  for (const m of text.matchAll(/(\d+(?:\.\d+)?)(ms|s|m)\b/g)) {
    const n = Number(m[1]);
    total += m[2] === "ms" ? n / 1000 : m[2] === "m" ? n * 60 : n;
  }
  return total;
}

const steps: Step[] = [];
const parts = log.split(/^== step: (.+?) ==$/m);
for (let i = 1; i + 1 < parts.length; i += 2) {
  const body = parts[i + 1];
  const done = /^done in (.+)$/m.exec(body);
  const failed = /^FAILED after ([^:]+):/m.exec(body);
  steps.push({
    name: parts[i],
    ok: done !== null,
    seconds: toSeconds(done ? done[1] : failed ? failed[1] : ""),
    warnings: (body.match(/^warning:/gm) ?? []).length,
  });
}

for (const s of steps) {
  console.log(`${s.name.padEnd(14, ".")} ${s.ok ? "ok  " : "FAIL"} ${s.seconds.toFixed(1).padStart(6)}s  warnings=${s.warnings}`);
}
console.log("steps", steps.length, "failed", steps.filter((s) => !s.ok).map((s) => s.name).join(","));
console.log("total", steps.reduce((a, s) => a + s.seconds, 0).toFixed(1));

const locs: string[] = [];
for (const m of log.matchAll(/at (?<file>[\w\/.]+):(?<line>\d+):(?<col>\d+)/g)) {
  locs.push(`${m.groups!.file}#L${m.groups!.line}`);
}
console.log(locs.join(" "), log.match(/'([^']+)'/)?.[1] ?? "");
const pkgs = [...log.matchAll(/([a-z-]+)@([\^~]?[\d.]+)/g)].map((m) => m[1] + " " + m[2].replace(/^[\^~]/, ""));
console.log(pkgs.join("; "));
const tests = /(\d+) of (\d+) tests failed/.exec(log);
if (tests) {
  const [, bad, all] = tests;
  console.log(`pass rate ${(((Number(all) - Number(bad)) / Number(all)) * 100).toFixed(1)}%`);
}
