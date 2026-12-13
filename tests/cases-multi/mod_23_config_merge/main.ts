// Tests cross-file configuration merging: defaults provides the base, env provides the override patch, and merge merges section by section and records the override trail.
import type { AppConfig } from "./types.ts";
import { DEFAULTS } from "./defaults.ts";
import { ENV_PATCH, ENV_SOURCE } from "./env.ts";
import { mergeConfig } from "./merge.ts";

function onOff(value: boolean): string {
  return value ? "on" : "off";
}

const first = mergeConfig(DEFAULTS, ENV_PATCH);
const cfg: AppConfig = first.config;

console.log("== 生效配置 (" + ENV_SOURCE + ") ==");
console.log("server.host      " + cfg.server.host);
console.log("server.port      " + cfg.server.port);
console.log("server.timeoutMs " + cfg.server.timeoutMs);
console.log("features.cache   " + onOff(cfg.features.cache));
console.log("features.metrics " + onOff(cfg.features.metrics));
console.log("features.beta    " + onOff(cfg.features.beta));
console.log("limits.maxItems  " + cfg.limits.maxItems);
console.log("limits.maxBytes  " + cfg.limits.maxBytes);
console.log("limits.retry     " + cfg.limits.retry);
console.log("log.level        " + cfg.log.level);
console.log("log.json         " + onOff(cfg.log.json));

console.log("== 覆盖轨迹 " + first.overrides.length + " 条 ==");
for (const item of first.overrides) {
  console.log(item.path + ": " + item.from + " -> " + item.to);
}

let enabled = 0;
if (cfg.features.cache) enabled += 1;
if (cfg.features.metrics) enabled += 1;
if (cfg.features.beta) enabled += 1;
if (cfg.log.json) enabled += 1;
console.log("布尔开关开启数 " + enabled);

const second = mergeConfig(cfg, {
  features: { beta: true, cache: false },
  limits: { maxBytes: 8192 },
});
console.log("== 第二次合并 ==");
console.log(
  "beta " + onOff(second.config.features.beta) +
    " cache " + onOff(second.config.features.cache) +
    " maxBytes " + second.config.limits.maxBytes,
);
console.log("新增覆盖 " + second.overrides.length + " 条");
for (const item of second.overrides) {
  console.log("  " + item.path + " " + item.from + " -> " + item.to);
}

console.log("默认值未被改写 " + (DEFAULTS.server.port === 3000));
console.log("默认缓存仍开启 " + DEFAULTS.features.cache);
console.log("生效端口 " + cfg.server.port + " 超时 " + cfg.server.timeoutMs);
console.log("第二次端口未变 " + (second.config.server.port === cfg.server.port));
console.log("最终 host " + second.config.server.host + " level " + second.config.log.level);
