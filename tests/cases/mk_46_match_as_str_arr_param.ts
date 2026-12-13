// A regex match result passed to a function as string[] (marked's outputLink(cap: string[])): groups that did not participate in the match are undefined,
// it is fine as long as they are not used as strings; it only stops when the element that actually reads undefined is used as a string
function first(cap: string[]): string {
  return cap[0] + "|" + cap[1];
}
function has3(cap: string[]): boolean {
  return cap.length > 3;
}
const re = /(a)(b)?(c)?/;
const m = re.exec("xa");
if (m) {
  console.log(first(m), has3(m), m.length);
}
