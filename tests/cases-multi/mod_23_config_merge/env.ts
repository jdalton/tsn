// Environment override module: simulates a patch parsed from environment variables, carrying only the fields that need changing.
import type { ConfigPatch } from "./types.ts";

export const ENV_SOURCE = "staging";

export const ENV_PATCH: ConfigPatch = {
  server: {
    port: 8080,
    timeoutMs: 5000,
  },
  features: {
    metrics: true,
  },
  limits: {
    maxItems: 250,
    retry: 4,
  },
  log: {
    level: "debug",
    json: true,
  },
};
