export * as Finder from "./finder.bun.ts";

export function findFiles(dir: string): string {
  return "bun:" + dir;
}
