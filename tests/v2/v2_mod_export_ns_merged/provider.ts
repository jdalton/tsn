export type Provider = {
  readonly id: string;
};

export const make = (id: string): Provider => ({ id });

export * as Provider from "./provider.ts";
