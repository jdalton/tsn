// Test assert's basic checks (ok, equal, notEqual, strictEqual, notStrictEqual): validate a config and print a one-line summary once all pass.
import assert from "node:assert";
import { ok, equal, notEqual, strictEqual, notStrictEqual } from "node:assert";

interface Config {
  host: string;
  port: number;
  debug: boolean;
  tags: string[];
}

const config: Config = { host: "example.org", port: 8080, debug: false, tags: ["api", "web"] };

// ok takes booleans, numbers, and strings; the module itself can also be called directly as a function, just like ok
ok(config.host.length > 0);
ok(config.port);
ok(config.tags[0]);
ok(config.debug === false, "debug 默认关着");
assert(config.host.length > 0);
assert(config.port);
assert(config.host);

// Strict comparison: numbers, strings, booleans
strictEqual(config.port, 8080);
strictEqual(config.host, "example.org");
strictEqual(config.debug, false);
notStrictEqual(config.port, 80);
notStrictEqual(config.host, "example.com");
notStrictEqual(config.debug, true);

// Loose comparison: same result when both sides have the same type
equal(config.port, 8080);
equal(config.host, "example.org");
equal(config.debug, false);
notEqual(config.port, 80);
notEqual(config.host, "example.com");
notEqual(config.debug, true);

// The same array (same reference) passes with strictEqual
strictEqual(config.tags, config.tags);

console.log("config ok:", config.host + ":" + String(config.port), "tags " + config.tags.join(","));
