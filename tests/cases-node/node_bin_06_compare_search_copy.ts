// equals / compare / indexOf / includes / lastIndexOf / copy / write / fill
const a = Buffer.from("hello world, hello node");
console.log(a.equals(Buffer.from("hello world, hello node")), a.equals(Buffer.from("hello")), a.equals(new Uint8Array(a)), Buffer.alloc(0).equals(Buffer.alloc(0)), a.equals(a));
console.log(Buffer.compare(Buffer.from("a"), Buffer.from("b")), Buffer.compare(Buffer.from("b"), Buffer.from("a")), Buffer.compare(Buffer.from("ab"), Buffer.from("a")), Buffer.compare(Buffer.from("a"), Buffer.from("ab")), Buffer.compare(Buffer.from("x"), Buffer.from("x")), Buffer.from([255]).compare(Buffer.from([1])), a.compare(a));
// Sort a batch of Buffers
const names = ["pear", "apple", "fig", "banana", "apple pie"].map((s) => Buffer.from(s));
names.sort((x, y) => Buffer.compare(x, y));
console.log(names.map((n) => n.toString()).join(","));
// Search for a string, a number, another chunk of bytes
console.log(a.indexOf("hello"), a.indexOf("hello", 1), a.indexOf("o"), a.indexOf("o", 5), a.indexOf("zzz"), a.indexOf(""), a.indexOf("", 100), a.indexOf("node", -4), a.indexOf("node", -3));
console.log(a.indexOf(111), a.indexOf(111, 5), a.indexOf(256 + 111), a.indexOf(0), a.indexOf(Buffer.from("world")), a.indexOf(new Uint8Array([44, 32])), a.indexOf(Buffer.alloc(0)));
console.log(a.lastIndexOf("hello"), a.lastIndexOf("o"), a.lastIndexOf("o", 10), a.lastIndexOf(104), a.lastIndexOf("zzz"), a.lastIndexOf(Buffer.from("l")), a.lastIndexOf("hello", 12), a.lastIndexOf("hello", -11));
console.log(a.includes("world"), a.includes("World"), a.includes(44), a.includes(Buffer.from("node")), a.includes("hello", 14), a.includes(""));
console.log(Buffer.from("68656c6c6f", "hex").indexOf("6c6c", 0, "hex"), a.indexOf("aGVsbG8=", "base64"));
// When treated as a Uint8Array by type, indexOf is still Buffer's (the number takes the low 8 bits)
const u: Uint8Array = a;
console.log(u.indexOf(111), u.indexOf(256 + 111), u.includes(256 + 104), u.lastIndexOf(256 + 101), new Uint8Array(a).indexOf(256 + 111));
// copy
const dst = Buffer.alloc(10, 0x2e);
console.log(Buffer.from("hello").copy(dst), dst.toString(), Buffer.from("hello").copy(dst, 7), dst.toString(), Buffer.from("abcdef").copy(dst, 1, 2, 4), dst.toString());
console.log(Buffer.from("xyz").copy(dst, 10), Buffer.from("xyz").copy(dst, 5, 3), Buffer.from("xyz").copy(dst, 0, 1, 100), dst.toString());
const u8 = new Uint8Array(4);
console.log(Buffer.from("ab").copy(u8, 1), u8.join(","));
// Move within itself
const self = Buffer.from("0123456789");
self.copy(self, 2, 0, 5);
console.log(self.toString());
// write
const w = Buffer.alloc(12, 0x2d);
console.log(w.write("hi"), w.write("there", 3), w.write("toolongtext", 8), w.toString());
console.log(w.write("é", 0), w.write("abcdef", 2, 3), w.write("ff00", 6, "hex"), w.write("aGk=", 8, 2, "base64"), w.toString("hex"));
const small = Buffer.alloc(4);
console.log(small.write("日本"), small.join(","), small.write("éé", 3), small.join(","));
// fill
console.log(Buffer.alloc(6).fill("ab").toString(), Buffer.alloc(5).fill(65).toString(), Buffer.alloc(6, 0x2e).fill("x", 2, 4).toString(), Buffer.alloc(4).fill("é").join(","), Buffer.alloc(4).fill("0a0b", "hex").join(","), Buffer.alloc(3, 1).fill("").join(","), Buffer.alloc(4).fill(300).join(","));
