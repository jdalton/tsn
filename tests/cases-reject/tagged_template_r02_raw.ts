// expect-error: error[TSN2024]: tagged templates (tag`…`) are not supported yet: only String.raw and functions whose first parameter is a string array are supported
// A tag declared with TemplateStringsArray may read `.raw`; the strings array built for function tags has only the cooked segments
// (codegen/strraw.rs), so such tags are reported, not approximated.
function show(s: TemplateStringsArray, ...v: unknown[]): string {
  return s.raw.join("|") + v.length;
}
console.log(show`a\n${1}b`);
