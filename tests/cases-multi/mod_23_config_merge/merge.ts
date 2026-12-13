// Merge module: overrides the default configuration with the patch field by field per section, and records each changed path and its original value.
import type { AppConfig, ConfigPatch } from "./types.ts";

export interface Override {
  path: string;
  from: string;
  to: string;
}

export interface MergeResult {
  config: AppConfig;
  overrides: Override[];
}

export function mergeConfig(base: AppConfig, patch: ConfigPatch): MergeResult {
  const overrides: Override[] = [];

  function note(path: string, from: string, to: string): void {
    if (from !== to) {
      overrides.push({ path: path, from: from, to: to });
    }
  }

  const host = patch.server?.host ?? base.server.host;
  note("server.host", base.server.host, host);
  const port = patch.server?.port ?? base.server.port;
  note("server.port", String(base.server.port), String(port));
  const timeoutMs = patch.server?.timeoutMs ?? base.server.timeoutMs;
  note("server.timeoutMs", String(base.server.timeoutMs), String(timeoutMs));

  const cache = patch.features?.cache ?? base.features.cache;
  note("features.cache", String(base.features.cache), String(cache));
  const metrics = patch.features?.metrics ?? base.features.metrics;
  note("features.metrics", String(base.features.metrics), String(metrics));
  const beta = patch.features?.beta ?? base.features.beta;
  note("features.beta", String(base.features.beta), String(beta));

  const maxItems = patch.limits?.maxItems ?? base.limits.maxItems;
  note("limits.maxItems", String(base.limits.maxItems), String(maxItems));
  const maxBytes = patch.limits?.maxBytes ?? base.limits.maxBytes;
  note("limits.maxBytes", String(base.limits.maxBytes), String(maxBytes));
  const retry = patch.limits?.retry ?? base.limits.retry;
  note("limits.retry", String(base.limits.retry), String(retry));

  const level = patch.log?.level ?? base.log.level;
  note("log.level", base.log.level, level);
  const json = patch.log?.json ?? base.log.json;
  note("log.json", String(base.log.json), String(json));

  const config: AppConfig = {
    server: { host: host, port: port, timeoutMs: timeoutMs },
    features: { cache: cache, metrics: metrics, beta: beta },
    limits: { maxItems: maxItems, maxBytes: maxBytes, retry: retry },
    log: { level: level, json: json },
  };

  return { config: config, overrides: overrides };
}
