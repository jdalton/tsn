// x instanceof Object: true if it is an object (not a primitive, null, or undefined)
class Schema { name = "s" }
interface Opts { schema?: string | Schema; n?: number }
function pick(o: Opts): string {
  if (o.schema instanceof Object) return "inst " + (o.schema as Schema).name;
  return "none " + typeof o.schema;
}
console.log(pick({ schema: new Schema() }), pick({ schema: "core" }), pick({}));
const vals: unknown[] = [1, "a", null, undefined, true, [1], { a: 1 }, () => 1, new Schema(), 10n, /x/];
console.log(vals.map(v => v instanceof Object).join(","));
const maybe: Schema | undefined = vals.length > 99 ? new Schema() : undefined;
console.log(maybe instanceof Object, new Map() instanceof Object, [1, 2] instanceof Object, (3 as unknown) instanceof Object);
