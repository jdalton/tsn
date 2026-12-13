export {};
try {
  throw { kind: "inner" };
} finally {
  console.log("finally before the uncaught exception");
}
