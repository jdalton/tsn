// A package without a stub: reading its exported constants, calling its exported functions, are all runtime members.
import { VERSION, toFile } from "fake-sdk";
import { MESSAGE_KINDS } from "fake-sdk/resources/messages.js";

console.log(MESSAGE_KINDS.length);
console.log(VERSION + toFile("a"));
