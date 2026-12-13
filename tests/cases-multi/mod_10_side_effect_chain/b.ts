// Dependency resolution module: reads toolchain capabilities, resolves project dependencies and gives the build order; prints an initialization once at the top level.
import { FEATURE_LTO, TOOLCHAIN_VERSION, supportsFeature } from "./c.ts";

export interface Dependency {
  name: string;
  weight: number;
}

export const DEPENDENCIES: Dependency[] = [
  { name: "core", weight: 1 },
  { name: "net", weight: 2 },
  { name: "codec", weight: 3 },
  { name: "ui", weight: 2 },
];

console.log("[init] 依赖解析模块");

export function dependencyCount(): number {
  return DEPENDENCIES.length;
}

export function buildOrder(): string {
  let order = "";
  for (const dep of DEPENDENCIES) {
    if (order.length > 0) order += " -> ";
    order += dep.name;
  }
  return order;
}

export function resolveSummary(): string {
  let weight = 0;
  for (const dep of DEPENDENCIES) weight += dep.weight;
  return "依赖 " + dependencyCount() + " 个，权重 " + weight + "，工具链 " + TOOLCHAIN_VERSION + "，lto=" + supportsFeature(FEATURE_LTO);
}
