// Reading by keyof subscript on an unknown narrowed to object (valibot's record: `input[entryKey as keyof typeof input]`):
// the type checker computes never, but a value is actually read
function entries(input: unknown): string[] {
  const out: string[] = [];
  if (input && typeof input === "object") {
    for (const key in input) {
      const value: unknown = input[key as keyof typeof input];
      out.push(`${key}=${JSON.stringify(value)}`);
    }
  }
  return out;
}
console.log(entries(JSON.parse('{"a":1,"b":[2,"x"],"c":null}')).join(" "));
console.log(entries(5).length);
