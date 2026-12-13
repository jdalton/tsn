// The entry file that runs first assigns to a global declared with declare global (fuse.js's __VERSION__ is replaced with a constant by the bundler's define; when not bundled it is assigned this way)
export {};
declare global {
  var __VERSION__: string;
  var __FLAG__: boolean;
}
globalThis.__VERSION__ = "7.5.0";
globalThis.__FLAG__ = false;
