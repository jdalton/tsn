function edit(regex: string, opt = "") {
  let source = regex;
  const obj = {
    replace: (name: string, val: string) => {
      source = source.replace(name, val);
      return obj;
    },
    getRegex: () => new RegExp(source, opt),
  };
  return obj;
}
const r = edit("a(b)c").replace("b", "x+").replace("c", "y").getRegex();
console.log(r.source, r.test("axxy"));
