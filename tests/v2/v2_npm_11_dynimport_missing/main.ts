export {};
import { core } from "pk/lib/core.js";
const show = (what: string) => (err: any) => {
  const dir = new URL(".", import.meta.url).pathname;
  console.log(what, err instanceof Error, err.name, err.code, Object.keys(err).join(","));
  console.log(String(err.message).split(dir).join("<dir>/"));
  console.log(String(err.url).split(dir).join("<dir>/"));
};
// @ts-ignore
import("pk/lib/index.js").then(() => console.log("loaded?"), show("subpath"));
// @ts-ignore
import("./missing.js").then(() => console.log("loaded?"), show("relative"));
console.log(core);
