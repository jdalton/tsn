// Object.defineProperty defining a plain data property on a dictionary (htmlparser2's __proto__ property name)
const attribs: { [k: string]: string } = {};
for (const [k, v] of [["a", "1"], ["__proto__", "p"], ["b", "2"], ["10", "ten"]]) {
  if (!Object.hasOwn(attribs, k)) {
    if (k === "__proto__") {
      Object.defineProperty(attribs, k, { value: v, writable: true, enumerable: true, configurable: true });
    } else {
      attribs[k] = v;
    }
  }
}
console.log(JSON.stringify(attribs), Object.keys(attribs).join(","), attribs["__proto__"]);
