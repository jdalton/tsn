// An object with a `promise: Promise<{…}>` field handed to a dynamic value (the openai SDK's workload-identity token state
// `{ controller, generation, promise, waiters }`): its field getter packs the Promise with a converter whose own shape table
// ({accessToken, expiresIn}) was registered after the shape tables were written (tsn_shape_S_… undeclared: invalid C).
type Tok = { accessToken: string; expiresIn: number };
type Pending = { generation: number; promise: Promise<Tok> };
const p: Pending = { generation: 1, promise: Promise.resolve({ accessToken: "a", expiresIn: 3 }) };
const d: unknown = p;
console.log(Object.keys(d as object).join(","), typeof (d as { promise: unknown }).promise);
p.promise.then((t) => console.log(t.accessToken, t.expiresIn));
