// Test os.userInfo: fetch and verify the current account (username, uid, gid, home directory, login shell), like writing a one-line identity note at startup.
import * as os from "node:os";

const info = os.userInfo();
console.log("run as", info.username, info.uid, info.gid);
console.log("home", info.homedir, info.homedir === os.homedir());
console.log("shell", info.shell === null ? "(none)" : info.shell);

// Properties of several fields
console.log(info.username.length > 0, info.uid >= 0, info.gid >= 0);
console.log(info.homedir.startsWith("/"));

// Fetching again should give the same result
const again = os.userInfo();
console.log(again.username === info.username, again.uid === info.uid, again.homedir === info.homedir);
console.log(os.userInfo().username === info.username);
