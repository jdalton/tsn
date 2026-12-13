// `const { a: _a, b: _b, ...rest } = m` where m's type is one member of a union (stored in the union group's struct, which has a tag):
// rest is a plain object of the member's other fields (pi-agent's withToolChanges on a SystemMessage of the Message union)
interface Sys { role: "system"; content: string; timestamp: number; toolsAdded?: string[]; toolsRemoved?: string[] }
interface Usr { role: "user"; content: string | number[]; timestamp: number }
type Msg = Sys | Usr;

function strip(m: Sys, added: string[]): Sys {
  const { toolsAdded: _a, toolsRemoved: _r, ...rest } = m;
  return { ...rest, ...(added.length > 0 ? { toolsAdded: added } : {}) };
}

const all: Msg[] = [
  { role: "user", content: [1, 2], timestamp: 1 },
  { role: "system", content: "base", timestamp: 2, toolsAdded: ["x"], toolsRemoved: ["y"] },
];
for (const m of all) {
  if (m.role === "system") {
    for (const s of [strip(m, []), strip(m, ["z"])]) {
      console.log(s.role, s.content, s.timestamp, s.toolsAdded?.join("+") ?? "-", s.toolsRemoved?.join("+") ?? "-");
    }
  } else {
    console.log(m.role, m.timestamp);
  }
}
