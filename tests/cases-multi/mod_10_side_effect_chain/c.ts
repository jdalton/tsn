// Toolchain probe module: outputs the compiler version and target platform capabilities; it is the bottom of the build chain and prints an initialization once at the top level.
export const TOOLCHAIN_VERSION = "tc-3.2";
export const TARGET_ARCH = "x86_64";
export const OPT_LEVEL = 2;
export const FEATURE_LTO = "lto";
export const FEATURE_SIMD = "simd";

console.log("[init] 工具链探测模块");

export function toolchainSummary(): string {
  return TOOLCHAIN_VERSION + "/" + TARGET_ARCH + "/O" + OPT_LEVEL;
}

export function supportsFeature(name: string): boolean {
  if (name === FEATURE_LTO) return true;
  if (name === FEATURE_SIMD) return false;
  return false;
}
