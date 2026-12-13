// Tests file: URLs: the host may be empty and localhost equals empty; drive letters have special rules; relative paths are relative to the file's directory.
function show(s: string, base?: string): void {
  const u = base === undefined ? new URL(s) : new URL(s, base);
  console.log(u.href, "| host=[" + u.host + "] path=" + u.pathname);
}

show("file:///etc/hosts");
show("file://localhost/etc/hosts");
show("file://server/share/doc.txt");
show("file:/usr/local/bin");
show("file:usr/local/bin");
show("file:///usr/../etc/./passwd");
show("file:///C:/Windows/System32");
show("file:///C|/Windows");
show("file:///C:/a/../../..");
show("file://C:/dir");
show("file:///home/me/我的文档/笔记.txt");
show("file:///with space/and#hash");
show("FILE:///UPPER/Case");

const base = "file:///home/me/project/src/main.ts";
show("util.ts", base);
show("../README.md", base);
show("/etc/hosts", base);
show("//nas/backup", base);
show("?raw", base);
show("../../../../../../x", base);
show("D:/other", "file:///C:/Users/me/a.txt");
show("/Windows", "file:///C:/Users/me/a.txt");

// Get the file name and extension.
function baseName(address: string): string {
  const parts = new URL(address).pathname.split("/");
  return parts[parts.length - 1];
}
console.log(baseName("file:///var/log/app.log"), baseName(base), baseName("file:///dir/") === "");
