// date-fns's locale: in a program that only uses localize, no Date value is used anywhere; Date appears only in types brought in via import type.
// To compute Loc's representation, a Date implementation is needed.
import type { Loc } from "./types.ts";
const loc: Loc = {
  code: "en",
  ordinal: (n) => n + (n % 10 === 1 && n !== 11 ? "st" : "th"),
};
console.log(loc.code, loc.ordinal(21), loc.ordinal(11), loc.pre === undefined);
