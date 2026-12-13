// node:vm (v2 built-in module): Node 24's names. A tsn program cannot compile JavaScript at run time: scripts, contexts and
// compileFunction say not supported. isContext is false for every object (no context can exist).
import { invalidArgType } from "./internal/errors.ts";

declare function __tsn2_unsupported(what: string): never;

export class Script {
  constructor(code: string, options?: unknown) {
    __tsn2_unsupported("vm.Script (run-time JavaScript compilation)");
  }
}
export function createContext(contextObject?: unknown, options?: unknown): never {
  __tsn2_unsupported("vm.createContext");
}
export function createScript(code: string, options?: unknown): Script {
  return new Script(code, options);
}
export function runInContext(code: string, contextifiedObject: unknown, options?: unknown): never {
  __tsn2_unsupported("vm.runInContext (run-time JavaScript compilation)");
}
export function runInNewContext(code: string, contextObject?: unknown, options?: unknown): never {
  __tsn2_unsupported("vm.runInNewContext (run-time JavaScript compilation)");
}
export function runInThisContext(code: string, options?: unknown): never {
  __tsn2_unsupported("vm.runInThisContext (run-time JavaScript compilation)");
}
export function isContext(object: unknown): boolean {
  if (typeof object !== "object" || object === null) throw invalidArgType("object", "object", object);
  return false;
}
export function compileFunction(code: string, params?: unknown, options?: unknown): never {
  __tsn2_unsupported("vm.compileFunction (run-time JavaScript compilation)");
}
export function measureMemory(options?: unknown): never {
  __tsn2_unsupported("vm.measureMemory");
}
export const constants = Object.freeze({
  USE_MAIN_CONTEXT_DEFAULT_LOADER: Symbol("vm_dynamic_import_main_context_default"),
  DONT_CONTEXTIFY: Symbol("vm_context_no_contextify"),
});
export default {
  Script, createContext, createScript, runInContext, runInNewContext, runInThisContext, isContext, compileFunction, measureMemory, constants,
};
