// Test the file-descriptor path: openSync/closeSync, readFileSync(fd)/writeFileSync(fd),
// fstatSync, readSync (buffer+offset+length+position), writeSync(fd, string),
// numeric flags (O_RDONLY|O_NONBLOCK, O_DIRECTORY).
import * as fs from "fs";
import * as path from "path";
import * as os from "os";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "tsn-fd-"));
const f = path.join(root, "f");

// Write via fd
let fd = fs.openSync(f, "w");
fs.writeFileSync(fd, "hello ");
const n = fs.writeSync(fd, "world\n");
console.log("written", n);
fs.closeSync(fd);

// Read via fd (read from the current position to the end)
fd = fs.openSync(f, "r");
const all = fs.readFileSync(fd);
console.log("content", JSON.stringify(all.toString()));
fs.closeSync(fd);

// fstatSync + numeric flags
fd = fs.openSync(f, fs.constants.O_RDONLY | fs.constants.O_NONBLOCK);
const st = fs.fstatSync(fd);
console.log("stat", st.isFile(), st.size);
fs.closeSync(fd);

// readSync: buffer + offset + length + null (current position)
fd = fs.openSync(f, "r");
const buf = Buffer.alloc(5);
console.log("read", fs.readSync(fd, buf, 0, 5, null), JSON.stringify(buf.toString()));
console.log("read2", fs.readSync(fd, buf, 0, 5, null), JSON.stringify(buf.toString()));
fs.closeSync(fd);

// readSync: with position (read from that offset, leaving the current position unchanged)
fd = fs.openSync(f, "r");
const buf2 = Buffer.alloc(5);
console.log("pread", fs.readSync(fd, buf2, 0, 5, 6), JSON.stringify(buf2.toString()));
fs.closeSync(fd);

// O_DIRECTORY opening a directory
const dfd = fs.openSync(root, fs.constants.O_RDONLY | fs.constants.O_DIRECTORY);
console.log("dirfd", dfd >= 0, fs.fstatSync(dfd).isDirectory());
fs.closeSync(dfd);

// closeSync error (fd does not exist)
try {
  fs.closeSync(999999);
  console.log("close no-error");
} catch (e) {
  const err = e as NodeJS.ErrnoException;
  console.log("close-err", err.code, err.syscall);
}

fs.rmSync(root, { recursive: true, force: true });
