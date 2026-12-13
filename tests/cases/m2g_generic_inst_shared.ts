// A generic validator class family whose method returns a union result over its type parameter (pi-schema's
// `ParseResult<T> = { ok: true; value: T } | { ok: false; errors: ValidationError[] }`), with the subclass created by an overloaded
// factory whose return type is computed from the schema (`CoercingValidator<Static<S>>`) and used through the default instance
// `CoercingValidator` (pi's ai/src/utils/validation.ts).
type JsonSchema = { type?: string; properties?: Record<string, JsonSchema>; required?: string[] };
type Static<S> = S extends { type: "number" } ? number : S extends { type: "string" } ? string : any;
interface ValidationError { readonly path: string; readonly message: string }
type ParseResult<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly errors: ValidationError[] };
type Check = (value: unknown) => boolean;
interface CompileOptions { readonly coerce?: boolean }

function compile<S extends JsonSchema>(schema: S, options: CompileOptions & { readonly coerce: true }): CoercingValidator<Static<S>>;
function compile<S extends JsonSchema>(schema: S, options?: CompileOptions): Validator<Static<S>>;
function compile<S extends JsonSchema>(schema: S, options: CompileOptions = {}): Validator<Static<S>> | CoercingValidator<Static<S>> {
  const check: Check = (v) => schema.type === undefined || typeof v === schema.type;
  return options.coerce === true ? new CoercingValidator(schema, options, check) : new Validator(schema, options, check);
}

class Validator<T = unknown> {
  readonly check: (value: unknown) => value is T;
  protected readonly schema: JsonSchema;
  constructor(schema: JsonSchema, _options: CompileOptions, check: Check) {
    this.check = check as (value: unknown) => value is T;
    this.schema = schema;
  }
  errors(value: unknown): ValidationError[] {
    if (this.check(value)) return [];
    return [{ path: "", message: `must be ${this.schema.type}` }];
  }
  validate(value: unknown): ParseResult<T> {
    return this.check(value) ? { ok: true, value } : { ok: false, errors: this.errors(value) };
  }
}

class CoercingValidator<T = unknown> extends Validator<T> {
  coerce(value: unknown): unknown {
    return this.schema.type === "number" && typeof value === "string" && value !== "" && !Number.isNaN(Number(value)) ? Number(value) : value;
  }
  parse(value: unknown): ParseResult<T> {
    return this.validate(this.coerce(value));
  }
}

const cache = new WeakMap<object, CoercingValidator>();
function getValidator(schema: JsonSchema): CoercingValidator {
  const cached = cache.get(schema);
  if (cached) return cached;
  const v = compile(schema, { coerce: true });
  cache.set(schema, v);
  return v;
}

function validateArgs(schema: JsonSchema, args: Record<string, unknown>, key: string): unknown {
  const result = getValidator(schema).parse(structuredClone(args[key]));
  if (result.ok) return result.value;
  const errors = result.errors.map((e) => `  - ${e.path === "" ? "root" : e.path}: ${e.message}`).join("\n");
  throw new Error(`Validation failed:\n${errors}`);
}

const num: JsonSchema = { type: "number" };
console.log(validateArgs(num, { a: "42" }, "a"), validateArgs(num, { a: 7 }, "a"));
try { validateArgs(num, { a: "x" }, "a"); } catch (e) { console.log((e as Error).message); }
const s = compile({ type: "string" as const });
console.log(s.validate("hi").ok, s.validate(3).ok);
