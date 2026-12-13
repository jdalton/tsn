// openai SDK internal/headers.ts as patched for tsn (lib/npm/_src/openai/PATCHES.md #6, interim): buildHeaders over every
// HeadersLike form (records with string / array / null / undefined values, [name, value] arrays, Headers, NullableHeaders from an
// earlier buildHeaders, undefined, null) and isEmptyHeaders. The functions below are a verbatim copy of the patched file; the
// output was checked identical to the real package's (unpatched) internal/headers.js under Node (PATCHES.md #6).
const isReadonlyArray = Array.isArray as (val: unknown) => val is readonly unknown[];
type HeaderValue = string | undefined | null;
type HeaderEntry = readonly (HeaderValue | readonly HeaderValue[])[];
type HeadersLike =
  | Headers
  | readonly HeaderValue[][]
  | Record<string, HeaderValue | readonly HeaderValue[]>
  | undefined
  | null
  | NullableHeaders;

const httpTokenHeaderName = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;

/**
 * @internal
 * Users can pass explicit nulls to unset default headers. When we parse them
 * into a standard headers type we need to preserve that information.
 */
// tsn PATCHES #6 (interim): branded by an internal class instead of a unique-symbol key (upstream:
// `{ [brand_privateNullableHeaders]: true; values: Headers; nulls: Set<string> }`); same own enumerable keys
class NullableHeadersImpl {
  /** Parsed headers. */
  values: Headers;
  /** Set of lowercase header names explicitly set to null. */
  nulls: Set<string>;
  constructor(values: Headers, nulls: Set<string>) {
    this.values = values;
    this.nulls = nulls;
  }
}
type NullableHeaders = NullableHeadersImpl;

function* iterateHeaders(headers: HeadersLike): IterableIterator<readonly [string, string | null]> {
  if (!headers) return;

  if (headers instanceof NullableHeadersImpl) {
    const { values, nulls } = headers;
    yield* values.entries();
    for (const name of nulls) {
      yield [name, null];
    }
    return;
  }

  // tsn PATCHES #6 (interim): upstream snapshots headers[Symbol.iterator] (Headers, arrays) and calls it, which also accepts other
  // iterables, then runs one loop over Iterable<HeaderEntry>. Here each HeadersLike member has its own loop, with what that loop
  // does for its rows: a Headers row is [name, string value]; a [name, value] array row has a HeaderValue value (never cleared).
  if (headers instanceof Headers) {
    for (const [name, value] of headers) yield [name, value];
    return;
  }
  if (isReadonlyArray(headers)) {
    for (const row of headers) {
      const name = row[0];
      if (typeof name !== 'string') throw new TypeError('expected header name to be a string');
      const value = row[1];
      if (value === undefined) continue;
      yield [name, value];
    }
    return;
  }
  const shouldClear = true;
  // (an object key is always a string: upstream's name check cannot fail here)
  for (const [name, row1] of Object.entries(headers ?? {})) {
    const values = isReadonlyArray(row1) ? row1 : [row1];
    let didClear = false;
    for (const value of values) {
      if (value === undefined) continue;

      // Objects keys always overwrite older headers, they never append.
      // Yield a null to clear the header before adding the new values.
      if (shouldClear && !didClear) {
        didClear = true;
        yield [name, null];
      }
      yield [name, value];
    }
  }
}

const buildHeaders = (newHeaders: HeadersLike[]): NullableHeaders => {
  const targetHeaders = new Headers();
  const nullHeaders = new Set<string>();
  for (const headers of newHeaders) {
    const seenHeaders = new Set<string>();
    for (const [name, value] of iterateHeaders(headers)) {
      if (!httpTokenHeaderName.test(name)) {
        throw new TypeError(`Header name must be a valid HTTP token ["${name}"]`);
      }
      const lowerName = name.toLowerCase();
      if (!seenHeaders.has(lowerName)) {
        targetHeaders.delete(lowerName);
        seenHeaders.add(lowerName);
      }
      if (value === null) {
        targetHeaders.delete(lowerName);
        nullHeaders.add(lowerName);
      } else {
        targetHeaders.append(lowerName, value);
        nullHeaders.delete(lowerName);
      }
    }
  }
  return new NullableHeadersImpl(targetHeaders, nullHeaders);
};

const isEmptyHeaders = (headers: HeadersLike) => {
  for (const _ of iterateHeaders(headers)) return false;
  return true;
};
const show = (label: string, h: NullableHeaders) => {
  const pairs: string[] = [];
  for (const [k, v] of h.values.entries()) pairs.push(k + "=" + v);
  console.log(label, pairs.join(" | "), "nulls:", [...h.nulls].join(","));
};
const defaults = buildHeaders([{ Accept: "application/json", "User-Agent": "pi", "X-Multi": ["a", "b"] }]);
show("defaults", defaults);
show("record", buildHeaders([defaults, { "x-multi": "c", accept: null, "X-Skip": undefined, "x-list": ["1", null, undefined, "2"] }]));
show("tuples", buildHeaders([defaults, [["x-multi", "d"], ["x-multi", "e"], ["x-null", null], ["X-Undef", undefined]]]));
show("headers", buildHeaders([defaults, new Headers({ "x-multi": "f", "Content-Type": "text/plain" })]));
show("nullable", buildHeaders([{ a: "1" }, buildHeaders([{ a: null, b: "2" }]), undefined, null]));
show("empty", buildHeaders([]));
show("order", buildHeaders([{ b: "1" }, { a: "2" }, [["c", "3"], ["b", "4"]]]));
console.log(isEmptyHeaders(undefined), isEmptyHeaders(null), isEmptyHeaders({}), isEmptyHeaders({ a: undefined }), isEmptyHeaders({ a: null }),
  isEmptyHeaders([]), isEmptyHeaders([["a", "1"]]), isEmptyHeaders(new Headers()), isEmptyHeaders(new Headers({ a: "1" })),
  isEmptyHeaders(buildHeaders([])), isEmptyHeaders(buildHeaders([{ a: null }])));
try {
  buildHeaders([{ "bad name": "x" }]);
} catch (e) {
  console.log((e as Error).name, (e as Error).message);
}
