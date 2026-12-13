// The type layer re-exported type-only (`export type *`), the runtime from the implementation (the shape of tsn's typebox stub).
export type * from "./decl.ts";
export { make, VERSION } from "./impl.ts";
import * as Impl from "./impl.ts";
export { Impl };
