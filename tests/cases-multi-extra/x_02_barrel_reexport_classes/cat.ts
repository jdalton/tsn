import { Animal } from "./zoo.ts";
export const sound = "meow";
export default class Cat extends Animal { speak(): string { return this.name + " " + sound; } }
console.log("cat");
