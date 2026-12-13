// pi's model-catalog.ts: typed JSON model data (a dictionary of dictionaries of structs) handed to
// `groups: ModelGroups` = Record<string, Record<string, object>>. The program also compares JSON values by identity
// (streaming-json.ts: `snapshot === this.#snapshot` on JsonValue), which used to block every copy into a dictionary of dynamic values.
import values from "./data.json" with { type: "json" };

type JsonValue = null | boolean | number | string | readonly JsonValue[] | JsonObject;
type JsonObject = { [key: string]: JsonValue };
let last: JsonValue | undefined = undefined;
function changed(v: JsonValue | undefined): boolean {
  if (v === last) return false;
  last = v;
  return true;
}

type ModelGroups = Record<string, Record<string, object>>;
function flatten(groups: ModelGroups, type: string): Record<string, object> {
  return Object.fromEntries(
    Object.values(groups)
      .flatMap((models) => Object.values(models))
      .filter((model) => (model as { type?: unknown }).type === type)
      .map((model) => [(model as { id: string }).id, model]),
  );
}
function flattenChat<const TGroups extends ModelGroups>(groups: TGroups): Record<string, object> {
  return flatten(groups, "chat");
}
const chat = flattenChat(values);
console.log(Object.keys(chat).join(","));
for (const [id, m] of Object.entries(chat)) console.log(id, (m as { name: string }).name, (m as { contextWindow: number }).contextWindow);
console.log(Object.keys(flatten(values, "image")).join(","));
console.log(changed({ a: 1 }), changed(last));
