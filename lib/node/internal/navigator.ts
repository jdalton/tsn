// The `navigator` global and its `Navigator` class (Node's lib/internal/navigator.js): read-only getters on the prototype
import { codedTypeError } from "./errors.ts";
import { availableParallelism } from "../os.ts";
import { platform as processPlatform, arch as processArch, version as processVersion } from "../process.ts";
import { defineGlobal, defineGlobalGetter } from "./globals.ts";

declare function __tsn2_unsupported(what: string): never;

let constructing = false;

export class Navigator {
  constructor() {
    if (!constructing) throw codedTypeError("ERR_ILLEGAL_CONSTRUCTOR", "Illegal constructor");
  }
  get hardwareConcurrency(): number { return availableParallelism(); }
  // Node takes it from ICU's default locale (the DateTimeFormat API's resolved locale); v2 runs as en-US (no mention of the
  // global's name here: src/nodelib.rs needed() would load its module, and link ICU, for every program using events)
  get language(): string { return "en-US"; }
  get languages(): string[] { return ["en-US"]; }
  get userAgent(): string { return "Node.js/" + processVersion.slice(1, processVersion.indexOf(".")); }
  get locks(): unknown { return __tsn2_unsupported("navigator.locks (Web Locks API)"); }
  get platform(): string {
    if (processPlatform === "darwin") return "MacIntel";
    if (processPlatform === "win32") return "Win32";
    if (processPlatform === "linux") {
      if (processArch === "ia32") return "Linux i686";
      if (processArch === "x64") return "Linux x86_64";
      return "Linux " + processArch;
    }
    if (processPlatform === "freebsd") return processArch === "ia32" ? "FreeBSD i386" : processArch === "x64" ? "FreeBSD amd64" : "FreeBSD " + processArch;
    if (processPlatform === "openbsd") return processArch === "ia32" ? "OpenBSD i386" : processArch === "x64" ? "OpenBSD amd64" : "OpenBSD " + processArch;
    if (processPlatform === "sunos") return processArch === "ia32" ? "SunOS i86pc" : "SunOS " + processArch;
    if (processPlatform === "aix") return "AIX";
    return processPlatform.charAt(0).toUpperCase() + processPlatform.slice(1) + " " + processArch;
  }
}
// Node's getters are enumerable (kEnumerableProperty)
for (const k of ["hardwareConcurrency", "language", "languages", "locks", "userAgent", "platform"]) {
  Object.defineProperty(Navigator.prototype, k, { enumerable: true });
}

constructing = true;
export const navigator: Navigator = new Navigator();
constructing = false;
defineGlobalGetter("navigator", navigator);
defineGlobal("Navigator", Navigator);
