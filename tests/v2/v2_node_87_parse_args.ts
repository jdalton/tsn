// node:util parseArgs: options, short clusters, multiple, default, allowPositionals, strict, allowNegative, tokens, errors
import util, { parseArgs } from "node:util";

function check(label: string, fn: () => unknown): void {
  try {
    const r = fn();
    console.log(label, "OK", JSON.stringify(r));
  } catch (e) {
    const err = e as Error & { code?: string };
    console.log(label, "ERR", err.name, err.code, JSON.stringify(err.message));
  }
}

// Basic flags, strings, short options, clusters, inline values, positionals, -- terminator, lone -
check("basic", () => {
  const r = parseArgs({
    args: ["-o", "2", "-vvq", "--out=/tmp/a.png", "--", "-x", "in.png", "-"],
    options: {
      opt: { type: "string", short: "o" },
      verbose: { type: "boolean", short: "v", multiple: true },
      quiet: { type: "boolean", short: "q" },
      out: { type: "string" },
    },
    allowPositionals: true,
    strict: true,
    tokens: true,
  });
  return { protoNull: Object.getPrototypeOf(r.values) === null, ...r };
});

// Default export + empty args
check("default-export", () => util.parseArgs({ args: [] }));

// Defaults (scalar + multiple, overridden + preserved)
check("defaults", () =>
  parseArgs({
    args: ["--over", "new", "--mOver", "b"],
    options: {
      s: { type: "string", default: "def" },
      b: { type: "boolean", default: true },
      ms: { type: "string", multiple: true, default: ["x", "y"] },
      mb: { type: "boolean", multiple: true, default: [true, false] },
      over: { type: "string", default: "old" },
      mOver: { type: "string", multiple: true, default: ["a"] },
    },
  }),
);

// Short option attached value, cluster + attached value, cluster + next arg, -f=val
check("short-attached", () =>
  parseArgs({
    args: ["-fhello", "-b", "-gworld"],
    options: {
      foo: { type: "string", short: "f" },
      bar: { type: "boolean", short: "b" },
      qux: { type: "string", short: "g" },
    },
    tokens: true,
  }),
);
check("short-cluster-attached", () =>
  parseArgs({
    args: ["-bfhello"],
    options: {
      bar: { type: "boolean", short: "b" },
      foo: { type: "string", short: "f" },
    },
    tokens: true,
  }),
);
check("short-cluster-end", () =>
  parseArgs({
    args: ["-bf", "hello"],
    options: {
      bar: { type: "boolean", short: "b" },
      foo: { type: "string", short: "f" },
    },
    tokens: true,
  }),
);
check("short-eq-is-val", () =>
  parseArgs({
    args: ["-f=hello", "-g", "-"],
    options: {
      foo: { type: "string", short: "f" },
      bar: { type: "string", short: "g" },
    },
    tokens: true,
  }),
);

// Empty inline value, dash inline value, multiple long options
check("inline-values", () =>
  parseArgs({
    args: ["--a=", "--a=-x", "--a", "z"],
    options: { a: { type: "string", multiple: true } },
    tokens: true,
  }),
);

// allowNegative (scalar, multiple, default override, non-strict)
check("neg-basic", () =>
  parseArgs({
    args: ["--no-color", "--foo", "--no-foo", "--foo"],
    options: {
      color: { type: "boolean", default: true },
      foo: { type: "boolean", multiple: true },
    },
    allowNegative: true,
    tokens: true,
  }),
);
check("neg-nonstrict", () =>
  parseArgs({
    args: ["--no-unknown", "--yes=1", "-xy", "pos", "-"],
    strict: false,
    allowNegative: true,
    tokens: true,
  }),
);

// strict: false edge cases (missing string value -> true, boolean with =val -> string, dash value allowed)
check("nonstrict-edge", () =>
  parseArgs({
    args: ["--b=val", "-f", "-x", "--s"],
    options: {
      b: { type: "boolean" },
      f: { type: "string", short: "f" },
      s: { type: "string" },
    },
    strict: false,
    tokens: true,
  }),
);

// Strict error cases (must match Node's error name, code, and message)
check("err-unknown-long", () => parseArgs({ args: ["--nope"], options: {} }));
check("err-unknown-short", () => parseArgs({ args: ["-x"], options: {} }));
check("err-unknown-cluster", () => parseArgs({ args: ["-ay"], options: { a: { type: "boolean", short: "a" } } }));
check("err-missing-long", () => parseArgs({ args: ["--foo"], options: { foo: { type: "string" } } }));
check("err-missing-short", () => parseArgs({ args: ["-f"], options: { foo: { type: "string", short: "f" } } }));
check("err-bool-val", () => parseArgs({ args: ["--foo=bar"], options: { foo: { type: "boolean", short: "f" } } }));
check("err-neg-val", () => parseArgs({ args: ["--no-foo=1"], options: { foo: { type: "boolean" } }, allowNegative: true }));
check("err-neg-string", () => parseArgs({ args: ["--no-foo"], options: { foo: { type: "string" } }, allowNegative: true }));
check("err-positional", () => parseArgs({ args: ["pos"], options: {} }));
check("err-ambig-long", () => parseArgs({ args: ["--foo", "-x"], options: { foo: { type: "string" } } }));
check("err-ambig-short", () => parseArgs({ args: ["-f", "--bar"], options: { foo: { type: "string", short: "f" } } }));
check("err-bad-type", () => parseArgs({ args: [], options: { a: { type: "number" as "string" } } }));
check("err-bad-short", () => parseArgs({ args: [], options: { a: { type: "string", short: "ab" } } }));
check("err-bad-default", () => parseArgs({ args: [], options: { a: { type: "string", default: 123 as unknown as string } } }));
check("err-bad-multi-def", () => parseArgs({ args: [], options: { a: { type: "string", multiple: true, default: "x" as unknown as string[] } } }));
check("err-bad-multi-elem", () => parseArgs({ args: [], options: { a: { type: "string", multiple: true, default: [123 as unknown as string] } } }));
check("err-bad-args", () => parseArgs({ args: "abc" as unknown as string[] }));
check("err-bad-strict", () => parseArgs({ args: [], strict: 1 as unknown as boolean }));
