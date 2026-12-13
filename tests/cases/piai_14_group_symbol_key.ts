// A union whose members carry a unique-symbol-keyed brand (openai 7.59.0's credential options: `readonly [x509TransportBrand]: true`
// next to plain fields). Plain object types skip symbol-keyed properties (their checker names are internal, carrying `@`); the union
// group struct took them as fields, and the generated C had a field named with the internal name (a C compile error).
const brand: unique symbol = Symbol("transport");
interface Transport { readonly [brand]: true; name: string }
interface Account { type: "account"; serviceAccountId: string; refreshBufferMs: number }
type Cred = Transport | Account;
function describe(c: Cred): string {
  return "type" in c ? "a:" + c.serviceAccountId + "/" + c.refreshBufferMs : "t:" + c.name;
}
const creds: Cred[] = [{ type: "account", serviceAccountId: "sa", refreshBufferMs: 5 }, { name: "x" } as Transport];
console.log(creds.map(describe).join(","));
const d: unknown = creds[0]; console.log((d as { serviceAccountId: string }).serviceAccountId);
