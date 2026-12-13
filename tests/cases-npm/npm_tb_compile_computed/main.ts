// Compile(computed schema): compile-time evaluation recognizes arrays' map / flatMap / filter / join, Object.keys / values / entries,
// strings' replace (one character class), typeof, ===, small functions with statements (for-of, if, adding fields to a local object) -- src/codegen/tbeval.rs.
// Written following pi's KeyIdSchema (pattern assembled from map / join) and ThemeJsonSchema (property table assembled in a loop). The verdicts must match the original typebox item by item.
import { Type, type TProperties, type TSchemaOptions } from "typebox";
import { Compile } from "typebox/compile";
import * as Value from "typebox/value";

// ---- The KeyIdSchema style ----
const Key = {
  escape: "escape" as const,
  enter: "enter" as const,
  plus: "+" as const,
  dot: "." as const,
  bracket: "[" as const,
  ctrl: <K extends string>(key: K): `ctrl+${K}` => `ctrl+${key}`,
  shift: <K extends string>(key: K): `shift+${K}` => `shift+${key}`,
} as const;
const modifiers = ["ctrl", "shift", "alt"] as const;
const baseKeyPattern = `(?:[a-z0-9]|${Object.values(Key)
  .flatMap((value) => (typeof value === "string" ? [value.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")] : []))
  .join("|")})`;
const duplicateModifierPattern = modifiers.map((modifier) => `${modifier}\\+.*${modifier}\\+`).join("|");
const KeyIdSchema = Type.Unsafe<string>(
  Type.String({
    pattern: `^(?!.*(?:${duplicateModifierPattern}))(?:(?:${modifiers.join("|")})\\+){0,3}${baseKeyPattern}$`,
    description: "Key identifier",
  }),
);
function keybindingValueSchema(options?: TSchemaOptions) {
  return Type.Union([KeyIdSchema, Type.Array(KeyIdSchema)], options);
}
const KeybindingValueSchema = keybindingValueSchema();

// ---- The ThemeJsonSchema style ----
interface Desc { slot: "fg" | "bg"; description: string; fallback?: string }
function defineTokens<const T extends Readonly<Record<string, Desc>>>(tokens: T): T {
  for (const [name, d] of Object.entries(tokens)) {
    if (d.fallback === undefined) continue;
    const fb = tokens[d.fallback];
    if (fb === undefined) throw new Error(`token ${name} has unknown fallback ${d.fallback}`);
    if (fb.slot !== d.slot) throw new Error(`token ${name}: fallback in a different slot`);
  }
  return tokens;
}
const TOKENS = defineTokens({
  accent: { slot: "fg", description: "Primary accent" },
  border: { slot: "fg", description: "Borders" },
  muted: { slot: "fg", description: "Muted", fallback: "border" },
  panel: { slot: "bg", description: "Panel background" },
});
function colorValue(description?: string) {
  return Type.Union([Type.String({ description: "Hex color" }), Type.Integer({ minimum: 0, maximum: 255 })], description ? { description } : {});
}
function tokenProperties(tokens: Readonly<Record<string, Desc>>): TProperties {
  const properties: TProperties = {};
  for (const [name, d] of Object.entries(tokens)) {
    const schema = colorValue(d.description);
    properties[name] = d.fallback === undefined ? schema : Type.Optional(schema);
  }
  return properties;
}
const ThemeSchema = Type.Object(
  { name: Type.String({ pattern: "^[^/]+$" }), colors: Type.Object(tokenProperties(TOKENS), { additionalProperties: false }) },
  { additionalProperties: false },
);

// ---- Other algorithms ----
const LEVELS = ["debug", "info", "warn"];
const names: string[] = [];
function levelUnion() {
  const members = [];
  for (const l of LEVELS) {
    if (l === "debug") continue;
    members.push(Type.Literal(l));
  }
  return Type.Union(members);
}
const Level = levelUnion();
const Picked = Type.Object(Object.fromEntries(Object.keys(TOKENS).filter((k) => k !== "panel").map((k) => [k, Type.Boolean()])));
const Lens = Type.Tuple(LEVELS.map((l) => Type.String({ minLength: l.length })));
const Joined = Type.String({ pattern: "^(" + LEVELS.concat(["error"]).join("|") + ")$", description: `${LEVELS.length} levels, has warn: ${LEVELS.includes("warn")}` });
// What can't be computed (a mutated global array): interpret and execute as before at runtime
names.push("x");
const Runtime = Type.Object(Object.fromEntries(names.map((n) => [n, Type.Number()])));

function show(name: string, rs: boolean[]): void {
  console.log(name + " " + rs.map((r) => (r ? "1" : "0")).join(""));
}
console.log(baseKeyPattern, duplicateModifierPattern);
const vKey = Compile(KeybindingValueSchema);
show("Key", (["a", "ctrl+a", "ctrl+shift+enter", "ctrl+ctrl+a", "+", "ctrl++", ".", "[", "x.y", ["a", "shift+escape"], ["a", 1], "", 3, null] as unknown[]).map((x) => vKey.Check(x)));
show("KeyV", (["alt+.", "alt+shift+ctrl+[", "meta+a"] as unknown[]).map((x) => Value.Check(KeybindingValueSchema, x)));
const vTheme = Compile(ThemeSchema);
show("Theme", ([
    { name: "t", colors: { accent: "#fff", border: 1, panel: 255 } },
    { name: "t", colors: { accent: "#fff", border: 1, muted: 2, panel: 0 } },
    { name: "t", colors: { accent: "#fff", border: 1 } },
    { name: "t", colors: { accent: "#fff", border: 256, panel: 1 } },
    { name: "t", colors: { accent: "#fff", border: 1, panel: 1, extra: 1 } },
    { name: "a/b", colors: { accent: "#fff", border: 1, panel: 1 } },
    { name: "t" },
  ] as unknown[]).map((x) => vTheme.Check(x)));
console.log(JSON.stringify(Object.keys(ThemeSchema.properties.colors.properties)), JSON.stringify(ThemeSchema.properties.colors.required));
const vLevel = Compile(Level);
show("Level", (["debug", "info", "warn", "error", 1] as unknown[]).map((x) => vLevel.Check(x)));
const vPicked = Compile(Picked);
show("Picked", ([{ accent: true, border: false, muted: true }, { accent: true, border: false }, { accent: 1, border: false, muted: true }] as unknown[]).map((x) => vPicked.Check(x)));
const vLens = Compile(Lens);
show("Lens", ([["debug", "info", "warn"], ["debu", "info", "warn"], ["debug", "info"]] as unknown[]).map((x) => vLens.Check(x)));
const vJoined = Compile(Joined);
show("Joined", (["debug", "error", "fatal", ""] as unknown[]).map((x) => vJoined.Check(x)));
const vRuntime = Compile(Runtime);
show("Runtime", ([{ x: 1 }, { x: "1" }, {}] as unknown[]).map((x) => vRuntime.Check(x)));
