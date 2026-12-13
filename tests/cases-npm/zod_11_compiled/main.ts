import { z } from "zod";

// Module-level constant schemas: tsn evaluates them at compile time and parses valid input with generated C (src/codegen/zconst.rs);
// invalid input goes to the interpreter. Every outcome must equal zod's on Node, for JSON input (dynamic objects) and literals.
const Role = z.enum(["admin", "user", "guest"]);
const Address = z.object({
  street: z.string().trim().min(1),
  zip: z.string().length(5),
  country: z.string().toUpperCase().default("us"),
});
const User = z.object({
  id: z.int().positive(),
  name: z.string().min(2).max(20),
  email: z.email(),
  age: z.number().gte(0).lt(150).optional(),
  role: Role,
  tags: z.array(z.string()).max(3),
  address: Address.nullable(),
  active: z.boolean().default(true),
  score: z.number().multipleOf(0.5).nullish(),
});
const Strict = z.strictObject({ a: z.literal(1), b: z.literal("x").optional() });
const Loose = z.looseObject({ k: z.string() });
const Shape = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("circle"), r: z.number() }),
  z.object({ kind: z.literal("rect"), w: z.number(), h: z.number() }),
]);
const Either = z.union([z.string(), z.number().int(), z.null()]);
const Dict = z.record(z.string(), z.number().nonnegative());
const Keys = z.record(z.enum(["x", "y"]), z.boolean());
const Pair = z.tuple([z.string(), z.number()]);
const Rest = z.tuple([z.string()], z.boolean());
const Picked = User.pick({ id: true, name: true });
const Part = Address.partial();
const Req = Part.required({ zip: true });
const Ext = Address.extend({ unit: z.string().optional() });
const Ro = z.object({ v: z.string().readonly() }).readonly();
const Nonopt = z.object({ v: z.string().optional().nonoptional() });
const Uuid = z.string().uuid();
const Dt = z.iso.datetime();

function show(label: string, s: z.ZodType, inputs: unknown[]): void {
  for (let i = 0; i < inputs.length; i++) {
    const r = s.safeParse(inputs[i]);
    if (r.success) console.log(label + "#" + i, "ok", JSON.stringify(r.data));
    else console.log(label + "#" + i, "err", JSON.stringify(r.error.issues));
  }
}
const J = (t: string): unknown => JSON.parse(t);

const goodUser = '{"id":1,"name":"Ann","email":"ann@x.io","role":"admin","tags":["a"],"address":{"street":"  Main  ","zip":"12345"},"extra":1}';
show("user", User, [
  J(goodUser),
  J('{"id":2,"name":"Bob","email":"b@y.org","age":40,"role":"user","tags":[],"address":null,"active":false,"score":2.5}'),
  J('{"id":3,"name":"Cy","email":"c@z.co","role":"guest","tags":["a","b","c"],"address":{"street":"x","zip":"00000","country":"de"},"score":null}'),
  J('{"id":0,"name":"Ann","email":"ann@x.io","role":"admin","tags":[],"address":null}'),
  J('{"id":1.5,"name":"A","email":"nope","role":"root","tags":["a","b","c","d"],"address":{"street":"   ","zip":"1"}}'),
  J('{"id":1,"name":"Ann","email":"ann@x.io","role":"admin","tags":[],"address":null,"score":0.3}'),
  J('{"id":1,"name":"Ann","email":"ann@x.io","role":"admin","tags":[],"address":null,"age":-1}'),
  J('{"id":1,"name":"Ann","email":"ann@x.io","role":"admin","tags":[],"address":null,"age":null}'),
  J("[]"),
  J("null"),
  J('"str"'),
  { id: 7, name: "Lit", email: "l@i.t", role: "user", tags: ["q"], address: null },
]);
show("strict", Strict, [J('{"a":1}'), J('{"a":1,"b":"x"}'), J('{"a":1,"c":2}'), J('{"a":2}'), J('{"a":1,"b":undefined}'.replace("undefined", "null"))]);
show("loose", Loose, [J('{"k":"v","z":1,"y":[1]}'), J('{"k":1}'), J('{"z":1}')]);
show("shape", Shape, [J('{"kind":"circle","r":1}'), J('{"kind":"rect","w":1,"h":2,"x":0}'), J('{"kind":"tri"}'), J('{"kind":"rect","w":1}'), J("{}")]);
show("either", Either, [J('"s"'), J("3"), J("3.5"), J("null"), J("true"), J("{}")]);
show("dict", Dict, [J('{"a":1,"b":0}'), J("{}"), J('{"a":-1}'), J('{"a":"1"}'), J("[]")]);
show("keys", Keys, [J('{"x":true,"y":false}'), J('{"y":true,"x":false}'), J('{"x":true}'), J('{"x":true,"y":true,"z":true}')]);
show("pair", Pair, [J('["a",1]'), J('["a"]'), J('["a",1,2]'), J('[1,"a"]')]);
show("rest", Rest, [J('["a"]'), J('["a",true,false]'), J('["a",1]')]);
show("picked", Picked, [J(goodUser), J('{"id":1}')]);
show("part", Part, [J("{}"), J('{"zip":"12345"}'), J('{"country":"fr"}'), J('{"street":""}')]);
show("req", Req, [J('{"zip":"12345"}'), J("{}")]);
show("ext", Ext, [J('{"street":"s","zip":"12345","unit":"4b"}'), J('{"street":"s","zip":"12345","unit":4}')]);
show("ro", Ro, [J('{"v":"a"}'), J('{"v":1}')]);
show("nonopt", Nonopt, [J('{"v":"a"}'), J("{}"), J('{"v":null}')]);
show("uuid", Uuid, [J('"123e4567-e89b-12d3-a456-426614174000"'), J('"nope"')]);
show("dt", Dt, [J('"2024-01-02T03:04:05Z"'), J('"2024-01-02"')]);

// parse (throwing) on both paths, and the output is a new object (the input is not changed)
const input = J(goodUser) as Record<string, unknown>;
const out = User.parse(input) as Record<string, unknown>;
console.log(JSON.stringify(out), out === input, JSON.stringify(input));
try {
  User.parse(J('{"id":"x"}'));
} catch (e) {
  console.log("thrown", (e as z.ZodError).issues.length, (e as Error).message.split("\n").length);
}
let total = 0;
for (let i = 0; i < 1000; i++) {
  const r = Shape.safeParse(J(i % 3 === 0 ? '{"kind":"circle","r":' + i + "}" : '{"kind":"rect","w":' + i + ',"h":2}'));
  if (r.success) total += r.data.kind === "circle" ? r.data.r : r.data.w * r.data.h;
}
console.log("total", total);
