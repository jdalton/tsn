// Test fs/promises writeFile / readFile: write several texts, read them back, and verify content and length.
import * as fsp from "fs/promises";
import * as path from "path";
import * as os from "os";

async function main(): Promise<void> {
  const root = await fsp.mkdtemp(path.join(os.tmpdir(), "tsn-fsp-55-"));
  const notes = ["first line\nsecond line\n", "", "no trailing newline", "tabs\tand \"quotes\"\n", "多字节：中文和 emoji 🙂\n"];
  let bytes = 0;
  for (let i = 0; i < notes.length; i++) {
    const file = path.join(root, "note-" + i + ".txt");
    await fsp.writeFile(file, notes[i]);
    const back = await fsp.readFile(file, "utf8");
    const st = await fsp.stat(file);
    bytes += st.size;
    console.log(i, back === notes[i], back.split("\n").length, st.size);
  }
  console.log("bytes on disk " + bytes);
  // Overwrite: the new content is shorter and the old content must not leave a tail
  const f = path.join(root, "overwrite.txt");
  await fsp.writeFile(f, "a long first version of the file");
  await fsp.writeFile(f, "short");
  console.log(await fsp.readFile(f, "utf8"), (await fsp.stat(f)).size);
  // Three argument forms
  await fsp.writeFile(f, "with encoding arg", "utf8");
  console.log(await fsp.readFile(f, "utf8"));
  await fsp.writeFile(f, "with options", { encoding: "utf-8" });
  console.log(await fsp.readFile(f, { encoding: "utf8" }));
  console.log(await fsp.readFile(f, { encoding: "utf8", flag: "r" }));
  await fsp.rm(root, { recursive: true, force: true });
  try {
    await fsp.stat(root);
    console.log("root still there");
  } catch (e) {
    console.log("root gone");
  }
}

main();
