// A module the program uses only in types: its functions are not generated, and its class's member bodies are explicit stops.
export function log(msg: string): string {
  return "log:" + msg;
}
export function defaultParse(s: string): string {
  return log(s).toUpperCase();
}
export class ApiPromise {
  parse: (s: string) => string;
  constructor(parse: (s: string) => string = defaultParse) {
    this.parse = parse;
  }
  static make = defaultParse; // a static initializer naming the module's function (openai's `static toFile = Uploads.toFile`)
  run(s: string): string {
    return this.parse(s);
  }
}
// no explicit constructor: the field initializers make the constructor (lib/classes/http.ts's HTTPParser `maxHeaderPairs = MAX_HEADER_PAIRS`)
export class Parser {
  maxPairs: number = MAX_PAIRS;
  label: string = log("parser");
}
const MAX_PAIRS = 2000;
export interface Options { promise?: ApiPromise; parser?: Parser; name: string }
