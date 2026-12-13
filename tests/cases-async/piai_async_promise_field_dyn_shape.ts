// A struct holding a Promise of another struct, put into a dynamic value (openai's x509 token exchange keeps a pending
// `Promise<X509ExchangedToken>` in an object that reaches dynamic values). Reading that field through the dynamic value packs the
// Promise's value with a converter generated while the JSON helpers are generated; the converter's shape table was registered after the
// shape tables had been emitted (C: "tsn_shape_S_… undeclared").
interface Tok { accessToken: string; expiresIn: number }
interface Holder { name: string; pending: Promise<Tok> }
const h: Holder = { name: "a", pending: Promise.resolve({ accessToken: "t", expiresIn: 3 }) };
const d: unknown = h;
console.log((d as { name: string }).name);
const p = (d as { pending: Promise<unknown> }).pending;
p.then((t) => console.log(JSON.stringify(t)));
