// Late optional keys on a union of object types sharing one struct (openai's ChatCompletionCreateParamsStreaming |
// NonStreaming): per variant, per object.
interface Base {
  model: string;
  tools?: string[];
  response_format?: { type: string };
  temperature?: number;
}
interface Streaming extends Base {
  stream: true;
  stream_options?: { include_usage: boolean };
}
interface NonStreaming extends Base {
  stream?: false | null;
}
type Params = Streaming | NonStreaming;

function snapshot(p: Params, i: number): Params {
  const s: Params = { ...p };
  if (i % 2 == 0) s.response_format = { type: "json" };
  if (i % 3 == 0) s.tools = ["t" + i];
  return s;
}
const ps: Params[] = [
  { model: "a", stream: true, stream_options: { include_usage: true } },
  { model: "b", stream: false },
  { model: "c", temperature: 0.1, stream: true },
  { stream: null, model: "d" },
];
for (let i = 0; i < 6; i++) {
  const s = snapshot(ps[i % ps.length], i);
  console.log(JSON.stringify(s));
  if (i == 4) {
    delete s.response_format;
    s.temperature = 2;
    s.response_format = { type: "again" };
    console.log(JSON.stringify(s));
  }
}
