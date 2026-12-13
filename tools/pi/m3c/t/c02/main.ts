// (JSON only: no enumeration of the struct, see m3c_01)
// Optional fields assigned after creation: Node appends a key that the object did not have, per object
// (openai ChatCompletionStream's snapshot.tools / snapshot.response_format on a copy of the params).
interface Fmt { type: string }
interface Params {
  model: string;
  messages: string[];
  tools?: string[];
  response_format?: Fmt;
  stream?: boolean;
  temperature?: number;
}

function build(i: number): Params {
  const p: Params = { model: "m" + i, messages: ["x"], stream: i % 2 == 0 };
  if (i % 3 == 0) p.response_format = { type: "json" };
  if (i % 2 == 1) p.tools = ["t" + i];
  if (i % 5 == 0) p.response_format = { type: "text" }; // already there for i % 15 == 0: keeps its place
  return p;
}

const all: Params[] = [];
for (let i = 0; i < 8; i++) all.push(build(i));
// a literal that writes the late fields itself keeps its own order
all.push({ model: "lit", messages: [], tools: ["a"], response_format: { type: "x" } });
for (const p of all) console.log(JSON.stringify(p));

// delete then add again: goes last
const d = build(3);
delete d.response_format;
d.response_format = { type: "again" };

// assigned in a callee, through a copy
function fill(s: Params, t: string[]) {
  s.tools = t;
}
const c: Params = { ...all[0] };
fill(c, ["late"]);
c.temperature = 0.5;
console.log(JSON.stringify(c));

// a local object that never escapes (would live in a region): output only
function local(i: number): string {
  const p: Params = { model: "loc", messages: [], stream: true };
  if (i > 0) p.temperature = i;
  p.tools = ["x"];
  if (i > 1) p.response_format = { type: "r" };
  p.tools = undefined; // stays a key, keeps its place
  p.tools = ["y"];
  return JSON.stringify(p);
}
for (let i = 0; i < 3; i++) console.log(local(i));
