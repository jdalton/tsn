/// <reference types="node" />
export {};
// cases-npm/npm_02_hosted_git_info (lru-cache): require("node:diagnostics_channel")
import dc from "node:diagnostics_channel";
const ch = dc.channel("x");
console.log(ch.hasSubscribers, typeof dc.tracingChannel);
