class H {
  pre(s: string) { return s + "!"; }
  prov() { return 3; }
}
type HA = Omit<H, "constructor">;
type HO = { [K in keyof HA]?: (this: H, ...args: Parameters<HA[K]>) => ReturnType<HA[K]> };
const ho: HO = {
  pre(s: string) { return s + "?"; },
  prov() { return 4; },
};
const h = new H();
console.log(ho.pre!.call(h, "a"), ho.prov!.call(h));
