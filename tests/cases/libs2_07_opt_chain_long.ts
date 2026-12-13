// A subscript and method call following an optional chain (hono's parseBody: contentType?.split(';')[0].trim().toLowerCase())
function media(ct: string | null) {
  const m = ct?.split(";")[0].trim().toLowerCase();
  return m === undefined ? "none" : m;
}
console.log(media(" Text/Plain ; charset=utf-8"), media(null));
const h = new Map<string, string>([["a", " X "]]);
console.log(JSON.stringify(h.get("a")?.trim()), JSON.stringify(h.get("b")?.trim().length));
interface Box { inner?: { name: string; tag?: string } }
const bs: (Box | undefined)[] = [undefined, {}, { inner: { name: " N " } }, { inner: { name: "x", tag: "T" } }];
for (const b of bs) console.log(JSON.stringify(b?.inner?.name.trim()), JSON.stringify(b?.inner?.tag?.toLowerCase()));
