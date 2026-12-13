// node:readline/promises — Interface whose question returns a Promise, and Readline (both defined in readline.ts)
import { PromisesInterface, Readline, createPromisesInterface } from "../readline.ts";

export { PromisesInterface as Interface, Readline, createPromisesInterface as createInterface };
export default { Interface: PromisesInterface, Readline, createInterface: createPromisesInterface };
