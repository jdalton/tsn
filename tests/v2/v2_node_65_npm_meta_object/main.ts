export {};
import { before, after, keys, same, proto, path } from "meta";
console.log(before === after, keys, same, proto, path);
const show = (m: object): string => Object.keys(m).join();
console.log(show(import.meta), import.meta.url.endsWith("/main.ts"));
