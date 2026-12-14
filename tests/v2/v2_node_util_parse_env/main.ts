// Adapted from Node.js v24.22.2 test/parallel/test-util-parse-env.js.
import { readFileSync } from "node:fs";
import util, { parseEnv } from "node:util";

function show(name: string, value: unknown): void {
  console.log(name, JSON.stringify(value));
}

const fixture = new URL("./valid.env", import.meta.url);
show("upstream", parseEnv(readFileSync(fixture, "utf8")));
show("exports", [util.parseEnv === parseEnv, util.parseEnv("DEFAULT=yes")]);
show("empty", parseEnv(""));
show("duplicates", parseEnv("FOO=bar\nFOO=baz\n"));
show("whitespace", parseEnv(
  " \t# comment\r\n\texport \t FOO\t = \t one \t # after value\r\n" +
  "export BAR=\r\nSPACED= \t\r\nBAZ=three\r\n" +
  "export\tQUX=tab\nCR=left\rright\nWIDE=\u00a0value\u00a0\n",
));
show("malformed", parseEnv(
  "no equals\n=ignored\nUNQUOTED=ok\n" +
  "TRAIL=\"quoted\" junk # ignored\n   #INDENTED=value\n" +
  "UNTERMINATED='literal # hash  \nNEXT=preserved\nTRAILING",
));
show("empty key", parseEnv("=\nA=B\n"));
show("encoding and order", parseEnv(
  "z=last\n😀=emoji\n10=ten\n\uE000=private use\n2=two\n\uFEFFA=B\n" +
  "\uFFFD=first\n\uD800=last\nNULL=left\0right\nSURROGATE=\uDFFF",
));

const result = parseEnv("__proto__=ignored\nconstructor=value\ntoString=other");
show("prototype", [result, Object.getPrototypeOf(result) === Object.prototype,
  Object.hasOwn(result, "__proto__"), Object.getOwnPropertyDescriptor(result, "constructor")]);

const parseUnknown = parseEnv as (value?: unknown) => Record<string, string>;
function invalid(name: string, call: () => unknown): void {
  try {
    call();
  } catch (error) {
    const e = error as Error & { code: string };
    show(name, [e instanceof TypeError, e.name, e.code, e.message]);
    return;
  }
  throw new Error("Expected invalid parseEnv argument: " + name);
}
invalid("missing", () => parseUnknown());
for (const value of [
  undefined, null, {}, [], 0, true, Symbol("env"), new String("A=B"),
  Object.create(null), { constructor: 1 },
]) {
  invalid("invalid", () => parseUnknown(value));
}
