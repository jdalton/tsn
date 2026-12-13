// The array of objects produced by arr.map(...) is passed to object[] / unknown[] (mini-agent turns the tool table into JSON in the request):
// The map result is a new array held by no one else; copying each element into a dynamic value is indistinguishable from the original
interface Spec {
  name: string;
  required: string[];
}

function schemas(specs: Spec[]): object[] {
  return specs.map((s) => ({ type: "function", function: { name: s.name, parameters: { required: s.required } } }));
}

function names(specs: Spec[]): unknown[] {
  const out: unknown[] = specs.filter((s) => s.required.length > 0).map((s) => ({ n: s.name }));
  return out;
}

const specs: Spec[] = [
  { name: "read", required: ["path"] },
  { name: "list", required: [] },
];
const body = { model: "m", tools: schemas(specs), picked: names(specs) };
console.log(JSON.stringify(body));
console.log(schemas(specs).length, JSON.stringify(schemas([])));
