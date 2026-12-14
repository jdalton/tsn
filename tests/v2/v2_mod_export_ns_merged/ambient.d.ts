declare module "ambient-mod" {
  export function check(): boolean;
}

import * as AmbientMod from "ambient-mod";

declare global {
  namespace AmbientRuntime {
    export const version: string;
    export function ping(): string;
  }
  export import AmbientGlobal = AmbientMod;
}
