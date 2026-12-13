// Object.create(null) used as a dictionary (@noble/curves' TAGGED_HASH_PREFIXES)
const CACHE: { [tag: string]: number[] } = Object.create(null);
function get(tag: string): number[] {
  let v = CACHE[tag];
  if (v === undefined) {
    v = [tag.length, tag.charCodeAt(0)];
    CACHE[tag] = v;
  }
  return v;
}
console.log(get('abc').join(','), get('abc') === get('abc'), get('toString').join(','), Object.keys(CACHE).join('|'));
