async function main() {
  const { createHash } = await import("node:crypto");
  console.log(createHash("sha256").update("x").digest("hex").slice(0, 16));
  const path = await import("node:path");
  console.log(path.join("a", "b"), typeof path.default?.join, Object.prototype.toString.call(path));
  try {
    await import("node:does-not-exist" as string);
  } catch (e) {
    console.log((e as { code?: string }).code);
  }
}
main();
