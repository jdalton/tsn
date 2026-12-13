import type { IdAllocator as _Unused } from "./alloc.ts";
export type Ids = import("./alloc.ts").IdAllocator;
export interface Step { readonly ids: Ids; }
