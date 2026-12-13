export {};
declare global {
  var __VERSION__: string;
  var __WORKER_IS_CJS__: boolean;
}
globalThis.__VERSION__ = "7.5.0";
globalThis.__WORKER_IS_CJS__ = false;
// 完整构建（rollup 的 replace）里这三个开关是真：这里在导入库之前设上，Node 和 tsn 一样
process.env.EXTENDED_SEARCH_ENABLED = "true";
process.env.LOGICAL_SEARCH_ENABLED = "true";
process.env.TOKEN_SEARCH_ENABLED = "true";
