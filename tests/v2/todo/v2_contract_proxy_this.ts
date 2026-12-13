export {};
class Theme {
  mode = "dark"; n = 0;
  getColorMode(): string { this.n++; return this.mode; }
  fg(s: string): string { return this.getColorMode() + ":" + s; }
}
const KEY = Symbol.for("x:theme");
function setT(t: Theme) { (globalThis as Record<symbol, Theme>)[KEY] = t; }
setT(new Theme());
const theme: Theme = new Proxy({} as Theme, {
  get(_target, prop) {
    const t = (globalThis as Record<symbol, Theme>)[KEY];
    if (!t) throw new Error("Theme not initialized.");
    return (t as unknown as Record<string | symbol, unknown>)[prop];
  },
});
let s = "";
for (let i = 0; i < 5; i++) s += theme.fg("a" + i) + theme.getColorMode();
console.log(s);
