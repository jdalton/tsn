export interface Ref {
  readonly dir: string;
}

export const Ref = {
  make(dir: string): Ref {
    return { dir };
  },
};

export interface Location {
  readonly tag: string;
}

export * as Location from "./location.ts";

export const label = "loc";
