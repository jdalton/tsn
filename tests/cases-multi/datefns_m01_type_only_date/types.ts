// A file only imported as a type: Date appears only here (in types)
export interface Loc {
  code: string;
  ordinal: (n: number) => string;
  // A field of generic function type whose type-parameter constraint is the built-in class Date (date-fns's FormatLongFn / preprocessor)
  pre?: <D extends Date>(date: D, parts: string[]) => string[];
}
