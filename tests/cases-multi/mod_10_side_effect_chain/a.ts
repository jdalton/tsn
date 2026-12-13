// Source compilation module: generates compilation units and artifact descriptions from the dependency resolution result; prints an initialization once at the top level.
import { DEPENDENCIES, buildOrder, resolveSummary } from "./b.ts";

export interface CompileArtifact {
  unit: string;
  sources: number;
  flags: string;
}

console.log("[init] 源码编译模块");

export function compilePlan(): CompileArtifact {
  let sources = 0;
  for (const dep of DEPENDENCIES) sources += dep.weight * 3;
  return {
    unit: "app",
    sources,
    flags: "-O2 -flto",
  };
}

export function compileSummary(): string {
  const plan = compilePlan();
  return "单元 " + plan.unit + " 源文件 " + plan.sources + " 标志 " + plan.flags;
}

export function compileReport(): string {
  return resolveSummary() + "；顺序 " + buildOrder() + "；" + compileSummary();
}
