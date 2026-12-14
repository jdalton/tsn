export const defaultRule = "ask";

export function allow(action: string): string {
  return "allow:" + action;
}
