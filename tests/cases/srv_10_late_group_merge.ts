// nowhere (grouped late), and the same structural helper takes that group's members, another interface and fixture literals.
interface Facts { name: string; online: boolean }
interface AgentInfo { name: string; status?: string | null; activity?: string | null; activityDetail?: string | null; role?: string | null; description?: string | null; computer?: Facts | null }
interface HumanInfo { name: string; role?: string | null; description?: string | null }
interface MemberAgent { name: string; status?: string | null; activity?: string | null; activityDetail?: string | null; role?: string | null; channelRole?: string | null; description?: string | null }
interface MemberHuman { name: string; role?: string | null; channelRole?: string | null; description?: string | null; servers?: string[] | null }
interface ServerData { agents?: AgentInfo[]; humans?: HumanInfo[] }
interface MembersData { agents?: MemberAgent[]; humans?: MemberHuman[] }
function statusLabel(agent: { status?: string | null; activity?: string | null; activityDetail?: string | null }): string {
  const lifecycle = agent.status?.trim() || "unknown";
  const activity = agent.activity?.trim();
  if (!activity) return lifecycle;
  const withDetail = agent.activityDetail?.trim() ? `${activity}: ${agent.activityDetail.trim()}` : activity;
  return activity === lifecycle ? lifecycle : `${lifecycle}; ${withDetail}`;
}
function channelRoleDetail(m: { channelRole?: string | null }): string { return m.channelRole ? ` [channel ${m.channelRole}]` : ""; }
function roleLabel(role?: string | null): string { return role && role !== "member" ? ` (${role})` : ""; }
function serverInfo(d: ServerData): string {
  let t = "";
  for (const a of d.agents ?? []) t += `@${a.name} (${statusLabel(a)})${roleLabel(a.role)}${a.computer ? " on " + a.computer.name : ""}\n`;
  for (const h of d.humans ?? []) t += `@${h.name}${roleLabel(h.role)}${h.description ? " — " + h.description : ""}\n`;
  return t;
}
function members(d: MembersData): string {
  let t = "";
  for (const a of d.agents ?? []) t += `@${a.name} (${statusLabel(a)})${channelRoleDetail(a)}\n`;
  for (const h of d.humans ?? []) t += `@${h.name}${channelRoleDetail(h)}${h.servers?.length ? " " + h.servers.join("/") : ""}\n`;
  return t;
}
function userInfo(user: { kind: "agent"; value: AgentInfo } | { kind: "human"; value: HumanInfo }): string {
  const lines = [`User: @${user.value.name}`, `Kind: ${user.kind}`];
  if (user.kind === "agent") lines.push(`Status: ${statusLabel(user.value)}`);
  const role = roleLabel(user.value.role);
  if (role) lines.push(`Role: ${role.slice(2, -1)}`);
  return lines.join("\n");
}
const sampleAgentInfo = { name: "Alice", status: "online", role: null, description: "example agent" };
const sampleHumanInfo = { name: "richard", role: "owner" as const, description: null };
const sampleAgentOnComputer: AgentInfo = { ...sampleAgentInfo, computer: { name: "mac-mini", online: true } };
console.log(serverInfo({ agents: [sampleAgentInfo, sampleAgentOnComputer, { name: "Bob", activity: "busy", activityDetail: "task 3" }], humans: [sampleHumanInfo] }));
console.log(members({ agents: [{ name: "Scout", status: "idle", channelRole: "admin" }, sampleAgentInfo], humans: [sampleHumanInfo, { name: "x", servers: ["s1", "s2"] }] }));
console.log(userInfo({ kind: "agent", value: sampleAgentInfo }));
console.log(userInfo({ kind: "human", value: sampleHumanInfo }));
console.log(JSON.stringify(sampleAgentOnComputer), Object.keys(sampleAgentOnComputer).join(","));
