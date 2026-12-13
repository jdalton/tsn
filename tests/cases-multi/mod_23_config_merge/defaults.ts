// Default configuration module: provides full default values for four sections, serving as the base for merging.
import type { AppConfig } from "./types.ts";

export const DEFAULTS: AppConfig = {
  server: {
    host: "127.0.0.1",
    port: 3000,
    timeoutMs: 2000,
  },
  features: {
    cache: true,
    metrics: false,
    beta: false,
  },
  limits: {
    maxItems: 100,
    maxBytes: 4096,
    retry: 2,
  },
  log: {
    level: "info",
    json: false,
  },
};
