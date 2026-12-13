// Tests cross-file default-export plugins: plugin defines the interface and registry, the two plugin files each export default an object, and main applies them and prints contributions.
import type { PluginRecord, RegistryResult } from "./plugin.ts";
import { PluginRegistry } from "./plugin.ts";
import uppercasePlugin from "./uppercase_plugin.ts";
import bracketPlugin from "./bracket_plugin.ts";

const registry = new PluginRegistry();
registry.register(uppercasePlugin);
registry.register(bracketPlugin);

const inputs: string[] = [
  "hello module",
  "typescript to native",
  "plugin chain",
];

console.log("=== 插件注册表 ===");
console.log("插件数量 " + registry.size());
console.log("插件列表 " + registry.names().join(", "));

for (const input of inputs) {
  console.log("-- 输入: " + input + " --");
  const result: RegistryResult = registry.applyAll(input);
  for (const record of result.records) {
    console.log(
      "  " + record.name + "@" + record.version + " 贡献: " + record.contribution + " 输出: " + record.output,
    );
  }
  console.log("  最终: " + result.output);
}

console.log("-- 注册表查询 --");
const found = registry.find("bracket");
console.log("查找 bracket: " + (found === null ? "未注册" : found.name + " " + found.version));
const missing = registry.find("minify");
console.log("查找 minify: " + (missing === null ? "未注册" : missing.name));

const single = new PluginRegistry();
single.register(bracketPlugin);
const singleResult: RegistryResult = single.applyAll("solo");
console.log("单插件 " + single.names().join(",") + " -> " + singleResult.output);

const empty = new PluginRegistry();
const emptyResult = empty.applyAll("untouched");
console.log("空注册表 " + empty.size() + " 输出 " + emptyResult.output);

const records: PluginRecord[] = registry.applyAll("count me").records;
let totalContributionLength = 0;
for (const record of records) {
  totalContributionLength += record.contribution.length;
}
console.log("贡献描述总长度 " + totalContributionLength);
console.log("插件名长度 " + uppercasePlugin.name.length + " " + bracketPlugin.name.length);
