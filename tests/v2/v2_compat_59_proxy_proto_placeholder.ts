export {};
// A generic `lazy<T extends object>(name, () => T): T` returns a placeholder `{}` whose prototype is a Proxy: the first property
// read, write, `in` check or getPrototypeOf builds the real value, swaps the real prototype in (Object.setPrototypeOf) and re-runs
// the real class's constructor on the placeholder itself (so identity is kept: the placeholder BECOMES the instance).
// tsn v1 types the result as T and represents it statically (struct / class instance), but the value is a plain object that changes
// class at runtime through a Proxy prototype: it needs the uniform object model of v2.
class Shape {
  kind: string;
  fields: Record<string, Shape>;
  constructor(def: { kind: string; fields?: Record<string, Shape> }) {
    this.kind = def.kind;
    this.fields = def.fields ?? {};
  }
  unwrap(): Shape {
    return this.fields["inner"] ?? this;
  }
  check(v: unknown): boolean {
    return this.kind === "string" ? typeof v === "string" : typeof v === "object" && v !== null;
  }
}

type Built = { def: { kind: string; fields?: Record<string, Shape> } };

const registered: Array<() => void> = [];

function lazy<T extends object>(name: string, factory: () => T): T {
  const placeholder = {} as T;
  let state: "pending" | "building" | "built" = "pending";
  const build = (): void => {
    if (state === "built") return;
    if (state === "building") throw new Error(`lazy(${name}): circular`);
    state = "building";
    const built = factory();
    Object.setPrototypeOf(placeholder, Object.getPrototypeOf(built));
    const ctor = (built as unknown as { constructor: new (d: unknown) => unknown }).constructor;
    const fresh = Reflect.construct(ctor, [(built as unknown as Built).def ?? built]);
    Object.assign(placeholder, fresh);
    state = "built";
    console.log(`built ${name}`);
  };
  Object.setPrototypeOf(
    placeholder,
    new Proxy({}, {
      get: (_t, key, receiver) => {
        build();
        return Reflect.get(placeholder, key, receiver);
      },
      has: (_t, key) => {
        build();
        return Reflect.has(placeholder, key);
      },
      getPrototypeOf: () => {
        build();
        return Reflect.getPrototypeOf(placeholder);
      },
    }),
  );
  registered.push(build);
  return placeholder;
}

const inner = new Shape({ kind: "string" });
const body = lazy("body", () => new Shape({ kind: "object", fields: { origin: new Shape({ kind: "optional", fields: { inner } }) } }));
console.log("before use", Object.keys(body).length);
const origin = body.fields["origin"].unwrap(); // first read builds it
console.log(origin === inner, origin.check("x"), origin.check(1));
console.log(body instanceof Shape, body.kind, Object.keys(body.fields).join(","));
const union = [body, inner].map((s) => s.kind).join("|");
console.log(union, registered.length);
