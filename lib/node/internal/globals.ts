// Globals that built-in modules implement (src/nodelib.rs GLOBALS: `process`, `URL`, `Event`, ...): a module puts
// its globals on the global object when it runs, so globalThis.process / (globalThis as any).URL see them, with Node's
// property shapes (data: writable + configurable; `process` / `Buffer`: a get / set accessor; `navigator`: a getter).
// (with TSN_V2_OPT=ckeys the value is a built-in global object: rt/tsn2_closed.h)
declare function __tsn2_cw_mark(v: unknown, name: string): void;
export function defineGlobal(name: string, value: unknown, enumerable: boolean = false): void {
  __tsn2_cw_mark(value, name);
  Object.defineProperty(globalThis, name, { value: value, writable: true, enumerable: enumerable, configurable: true });
}
// process / Buffer: assigning replaces the accessor with a plain data property (Node's defineReplaceableLazyAttribute)
export function defineGlobalAccessor(name: string, value: unknown): void {
  __tsn2_cw_mark(value, name);
  Object.defineProperty(globalThis, name, {
    get() { return value; },
    set(v: unknown) { Object.defineProperty(globalThis, name, { value: v, writable: true, enumerable: true, configurable: true }); },
    enumerable: false,
    configurable: true,
  });
}
export function defineGlobalGetter(name: string, value: unknown): void {
  __tsn2_cw_mark(value, name);
  Object.defineProperty(globalThis, name, { get() { return value; }, enumerable: true, configurable: true });
}
