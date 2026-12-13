// libbug_02: when an overloaded function's implementation takes the throw path, the call site treats the returned zero value as a string and traps on the spot (exit 70);
// in Node it is a normal exception that can be caught / at top level it prints "Uncaught ..." then exits 1.
// uuid's v1/v4: the "throw new Error(...) when there are fewer than 16 random bytes" path becomes a runtime trap this way.
// The shape must match the library: the overload signature says it returns string, while the implementation says string | Uint8Array (on error it returns the zero value).
function v1(options: { random?: Uint8Array }, buf?: undefined): string;
function v1(options: { random?: Uint8Array }, buf?: Uint8Array): string | Uint8Array;
function v1(options: { random?: Uint8Array }, buf?: Uint8Array): string | Uint8Array {
  const rnds = options.random ?? new Uint8Array(16);
  if (rnds.length < 16) {
    throw new Error("Random bytes length must be >= 16");
  }
  return rnds;
}

// Thrown at the call site: catch receives the message
try {
  v1({ random: new Uint8Array(4) });
  console.log("no throw");
} catch (e) {
  console.log("caught:", (e as Error).message);
}

// On the normal path it matches Node
const ok = v1({ random: new Uint8Array(16) }, new Uint8Array(0));
if (ok instanceof Uint8Array) console.log("bytes", ok.length);
else console.log("str", ok.length);

// The program can keep running after the error is thrown
try {
  v1({ random: new Uint8Array(2) });
} catch (e) {
  console.log("again:", (e as Error).name);
}
console.log("done");
