// `'k' in x` on an `unknown` x narrows it to `object & Record<"k", unknown>`, which says nothing about the rest of its shape:
// the value can be a class instance, an Error or a plain object (openai's isAbortError).
function isAbortError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    (("name" in err && (err as any).name === "AbortError") ||
      ("message" in err && String((err as any).message).includes("Canceled")))
  );
}
class Thing {
  name = "thing";
}
const abort = new Error("stop");
abort.name = "AbortError";
for (const v of [abort, new Error("Canceled here"), new Error("x"), new Thing(), { name: "AbortError" }, { message: "Canceled" }, {}, 3, null]) {
  console.log(isAbortError(v));
}
function nameOf(x: unknown): string {
  if (typeof x === "object" && x !== null && "name" in x) return String(x.name);
  return "-";
}
console.log(nameOf(abort), nameOf(new Thing()), nameOf({ name: 5 }), nameOf([]));
