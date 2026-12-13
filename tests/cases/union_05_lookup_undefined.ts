// Tests T | undefined: a lookup miss returns undefined and the caller explicitly takes the fallback branch.
const regionCodes: string[] = ["us", "eu", "ap", "sa"];
const regionNames: string[] = ["us-east", "eu-west", "ap-south", "sa-east"];

function lookupRegion(code: string): string | undefined {
  for (let i = 0; i < regionCodes.length; i++) {
    if (regionCodes[i] === code) {
      return regionNames[i];
    }
  }
  return undefined;
}

const incoming: string[] = ["us", "xx", "eu", "ap", "zz", "us", "sa", "nope", "eu", "us"];
let hits = 0;
let misses = 0;
let nameChars = 0;
let unknownText = "";
let firstName: string | undefined = undefined;
for (const code of incoming) {
  const name = lookupRegion(code);
  if (name !== undefined) {
    hits++;
    nameChars += name.length;
    if (firstName === undefined) firstName = name;
  } else {
    misses++;
    unknownText = unknownText.length === 0 ? code : unknownText + "," + code;
  }
}
const hitRate = hits / incoming.length;
const firstText = firstName === undefined ? "(none)" : firstName;
console.log("queries", incoming.length, "hits", hits, "misses", misses);
console.log("nameChars", nameChars, "hitRate", hitRate);
console.log("unknown", unknownText, "first", firstText);
