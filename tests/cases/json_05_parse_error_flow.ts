// Testing control flow on parse errors: continuing after the error, finally, propagating across functions, and supplying a default value on error.
interface Settings { retries: number; label: string }

function parseSettings(text: string, fallback: Settings): Settings {
  try {
    const s: Settings = JSON.parse(text);
    return s;
  } catch (e) {
    return fallback;
  }
}

function countValid(lines: string[]): number {
  let ok = 0;
  for (const line of lines) {
    try {
      JSON.parse(line);
      ok++;
    } catch (e) {
      // Skipping invalid lines
    }
  }
  return ok;
}

function parseOrThrow(text: string): unknown {
  return JSON.parse(text);
}

function describe(text: string): string {
  let state = "start";
  try {
    const v = parseOrThrow(text);
    state = "parsed " + JSON.stringify(v);
  } catch (e) {
    state = "failed " + (e instanceof Error ? e.name : "?");
  } finally {
    state += " done";
  }
  return state;
}

const dflt: Settings = { retries: 3, label: "default" };
const a = parseSettings('{"retries":5,"label":"custom"}', dflt);
const b = parseSettings('{"retries":5,"label":', dflt);
const c = parseSettings("not json", dflt);
console.log(a.retries, a.label, b.retries, b.label, c.retries, c.label);

console.log(countValid(["1", "[", "{}", '{"a":', '"s"', "nope", "[1,2]", ""]));
console.log(describe("[1,2,3]"));
console.log(describe("[1,2,3"));
console.log(describe('{"k":"v"}'));
console.log(describe("{k:v}"));

let caught = 0;
const messages: string[] = [];
for (const text of ["{", "[1,", '"x', "01", "tru"]) {
  try {
    parseOrThrow(text);
  } catch (e) {
    caught++;
    if (e instanceof SyntaxError) messages.push(e.message);
  }
}
console.log(caught, messages.length);
for (const m of messages) console.log(" ", m);

function nested(text: string): string {
  try {
    try {
      JSON.parse(text);
      return "inner ok";
    } finally {
      console.log("inner finally for", JSON.stringify(text));
    }
  } catch (e) {
    return "outer caught " + (e as Error).name;
  }
}
console.log(nested("1"));
console.log(nested("?"));
