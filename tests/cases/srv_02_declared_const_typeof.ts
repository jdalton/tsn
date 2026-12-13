// Unbundled (Node running the source, or a tsn program) they do not exist: typeof is "undefined" and the guarded read never runs.
declare const __BAKED_VERSION__: string | undefined;
declare const __BAKED_SHA__: string | undefined;
declare let __BAKED_FLAG__: boolean;

function bakedVersion(): string | undefined {
  return typeof __BAKED_VERSION__ === "string" ? __BAKED_VERSION__ : undefined;
}

function bakedSha(fallback: string): string {
  if (typeof __BAKED_SHA__ !== "undefined" && __BAKED_SHA__) return __BAKED_SHA__;
  return fallback;
}

function flag(): boolean {
  if (typeof __BAKED_FLAG__ === "boolean") {
    return __BAKED_FLAG__;
  }
  return false;
}

console.log(bakedVersion() ?? "dev");
console.log(bakedSha("unknown"));
console.log(flag());
console.log(typeof __BAKED_VERSION__);
