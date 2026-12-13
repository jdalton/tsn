// Optional fields filled in after creation, each at one place, in declaration order, right after the object is built (pi's
// `mcp list --json` server reports): Node appends them after the literal's keys in that order, which is the declaration order.
interface Report {
  name: string;
  scope: string;
  override?: string;
  enabled: boolean;
  state: string;
  tools: string[];
  toolExposure?: Record<string, string>;
  resources?: true;
  error?: string;
}
async function probe(i: number): Promise<Report> {
  const report: Report = {
    name: "s" + i,
    scope: i % 2 ? "global" : "project",
    ...(i === 2 ? { override: "/p/mcp.json" } : {}),
    enabled: i !== 3,
    state: "disabled",
    tools: [],
  };
  if (!report.enabled) return report;
  await Promise.resolve();
  report.state = i === 4 ? "failed" : "connected";
  report.tools = i === 1 ? ["a", "b"] : [];
  const overrides: (readonly [string, string])[] = i === 1 ? [["a", "direct"]] : [];
  if (overrides.length > 0) report.toolExposure = Object.fromEntries(overrides);
  if (i % 2 === 1) report.resources = true;
  if (report.state !== "connected") {
    report.error = "boom " + i;
  }
  return report;
}
async function main(): Promise<void> {
  const reports = await Promise.all([0, 1, 2, 3, 4, 5].map((i) => probe(i)));
  console.log(JSON.stringify({ servers: reports }, null, 2));
}
void main();
