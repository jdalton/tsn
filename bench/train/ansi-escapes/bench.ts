// ansi-escapes: cursor movement, erase, scroll, links and images escape sequences assembled into a screen script.
import ansiEscapes from "ansi-escapes";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
let h = 3, len = 0;
for (let i = 0; i < 300000; i++) {
  let s = "";
  switch (rnd(10)) {
    case 0: s = ansiEscapes.cursorTo(rnd(120), rnd(3) == 0 ? undefined : rnd(40)); break;
    case 1: s = ansiEscapes.cursorMove(rnd(41) - 20, rnd(21) - 10); break;
    case 2: s = ansiEscapes.eraseLines(rnd(8)); break;
    case 3: s = ansiEscapes.cursorUp(rnd(5)) + ansiEscapes.cursorDown(rnd(5)) + ansiEscapes.cursorForward(rnd(5)) + ansiEscapes.cursorBackward(rnd(5)); break;
    case 4: s = ansiEscapes.link(word(), "https://example.com/" + word() + "/" + rnd(1000)); break;
    case 5: s = ansiEscapes.scrollUp + ansiEscapes.scrollDown + ansiEscapes.eraseDown + ansiEscapes.eraseScreen; break;
    case 6: s = ansiEscapes.cursorSavePosition + ansiEscapes.cursorHide + word() + ansiEscapes.cursorShow + ansiEscapes.cursorRestorePosition; break;
    case 7: s = ansiEscapes.image(new Uint8Array([rnd(256), rnd(256), rnd(256), 1, 2, 3]), { width: rnd(80), height: "auto", preserveAspectRatio: rnd(2) == 0 }); break;
    case 8: s = ansiEscapes.cursorNextLine + ansiEscapes.cursorPrevLine + ansiEscapes.eraseEndLine + ansiEscapes.eraseStartLine + ansiEscapes.eraseLine; break;
    default: s = ansiEscapes.clearScreen + ansiEscapes.beep + ansiEscapes.cursorGetPosition + ansiEscapes.cursorLeft; break;
  }
  h = hash(h, s); len += s.length;
  if (i % 30000 == 0) console.log(JSON.stringify(s));
}
console.log("hash", h, "len", len);
