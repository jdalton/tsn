// A generic arrow function's value type and its one-copy body must agree on the representation of
// Result<K> inside a Promise (the value type used to instantiate K by its constraint: a fresh union, a dynamic value).
type Key = "a" | "b";
interface ResultByKey { a: number; b: string }
type Result<K extends Key> =
  | { ok: true; data: ResultByKey[K] }
  | { ok: false; error: { message: string; code: number } };

const g1 = <K extends Key>(r: Result<K>): Result<K> => {
  console.log("g1", r.ok);
  return r;
};
const g2 = async <K extends Key>(r: Result<K>): Promise<Result<K>> => {
  console.log("g2", r.ok);
  return r;
};
const g3 = async <K extends Key>(p: Promise<Result<K>>): Promise<boolean> => {
  const r = await p;
  console.log("g3", r.ok);
  return r.ok;
};

async function main() {
  const e: Result<"b"> = { ok: false, error: { message: "nope", code: 404 } };
  console.log(g1<"b">(e).ok);
  console.log((await g2<"b">(e)).ok);
  console.log(await g3<"b">(Promise.resolve(e)));
  console.log(await g3(Promise.resolve(e)));
}
main();
