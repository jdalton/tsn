import { inc } from "./fns.ts";
export const viaImport = inc; // another module's closure: this module stays dynamic
