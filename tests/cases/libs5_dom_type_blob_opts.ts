// A type declared in lib.dom.d.ts (BlobPropertyBag) must not be treated as a type absent from Node: c ? undefined : { ... } is passed to a built-in class
function g(o?: { type?: string }): Blob {
  return new Blob(["ab"], o === undefined ? undefined : { type: o.type });
}
console.log(g({ type: "text/plain" }).type, g().size);
