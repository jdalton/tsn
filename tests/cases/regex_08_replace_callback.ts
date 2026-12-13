// Test replace's callback: replace placeholders in a template with values, convert snake_case names to camelCase, and convert temperatures from Fahrenheit to Celsius.
function camel(s: string): string {
  return s.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

function snake(s: string): string {
  return s.replace(/[A-Z]/g, (ch) => "_" + ch.toLowerCase());
}

console.log(camel("user_first_name"), camel("already"), camel("a_b_c_d"));
console.log(snake("userFirstName"), snake("parseHTTPResponse"));

const values = new Map<string, string>();
values.set("name", "Li Wei");
values.set("count", "3");
values.set("when", "Friday");
const tpl = "Hello {{name}}, you have {{count}} new messages since {{when}}. {{unknown}} stays.";
const filled = tpl.replace(/\{\{(\w+)\}\}/g, (whole: string, key: string) => {
  const v = values.get(key);
  return v === undefined ? whole : v;
});
console.log(filled);

const weather = "Mon 68F, Tue 75F, Wed 50F";
console.log(weather.replace(/(\d+)F/g, (_, f) => String(Math.round(((Number(f) - 32) * 5) / 9)) + "C"));

// The callback receives the position and the original string.
const marked = "a.b.c".replace(/\./g, (dot: string, offset: number, whole: string) => `<${offset}/${whole.length}>`);
console.log(marked);

// The callback uses variables from outside.
let calls = 0;
const numbered = "x x x".replace(/x/g, () => {
  calls++;
  return "x" + calls;
});
console.log(numbered, calls);

// Replace only the first one.
console.log("aaa".replace(/a/, (m) => m.toUpperCase()));
// Groups that may not participate in the match, typed as nullable.
console.log("1px 2em 3".replace(/(\d+)(px|em)?/g, (_: string, n: string, unit: string | undefined) => (unit === undefined ? n + "?" : n + "(" + unit + ")")));
