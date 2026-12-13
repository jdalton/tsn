// Performance of static reflection (the Node side): JSON.parse, typebox 1.3.27's Value.Check (interpreted) and the validator produced by Compile.
// Usage: node --experimental-strip-types node.mjs <directory containing the typebox package>
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { N, makeJson } from "./data.ts";
import { performance } from "node:perf_hooks";
const dir = process.argv[2];
const { Type } = await import(pathToFileURL(join(dir, "build/index.mjs")).href);
const { Value } = await import(pathToFileURL(join(dir, "build/value/index.mjs")).href);
const { Compile } = await import(pathToFileURL(join(dir, "build/compile/index.mjs")).href);

const Pos = Type.Union([
  Type.Object({ kind: Type.Literal("point"), x: Type.Number(), y: Type.Number() }),
  Type.Object({ kind: Type.Literal("none") }),
]);
const User = Type.Object({
  id: Type.Integer({ minimum: 0 }),
  name: Type.String({ minLength: 1 }),
  email: Type.String({ format: "email" }),
  age: Type.Integer({ minimum: 0, maximum: 150 }),
  score: Type.Number(),
  active: Type.Boolean(),
  role: Type.Union([Type.Literal("admin"), Type.Literal("user"), Type.Literal("guest")]),
  tags: Type.Array(Type.String()),
  pos: Pos,
});
const Users = Type.Array(User);
const UsersPlain = Type.Array(Type.Object({ ...User.properties, email: Type.String() }));

const text = makeJson(N);
const ROUNDS = 10;
function time(name, f) {
  let best = 1e18, sum = 0;
  for (let r = 0; r < ROUNDS; r++) {
    const t0 = performance.now();
    sum += f();
    const t = performance.now() - t0;
    if (t < best) best = t;
  }
  console.log(name + " " + best.toFixed(2) + " ms（校验和 " + sum + "）");
}
time("JSON.parse", () => JSON.parse(text).length);
const C = Compile(Users);
time("JSON.parse + 编译的 Check", () => { const v = JSON.parse(text); return C.Check(v) ? v.length : -1; });
const v = JSON.parse(text);
time("Compile(...).Check", () => (C.Check(v) ? 1 : 0));
const CP = Compile(UsersPlain);
time("Compile(...).Check（email 不查格式）", () => (CP.Check(v) ? 1 : 0));
time("Value.Check（解释）", () => (Value.Check(Users, v) ? 1 : 0));
time("Value.Errors", () => [...Value.Errors(Users, v)].length);
