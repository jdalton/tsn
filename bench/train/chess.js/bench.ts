// chess.js: play generated games (a random legal move each ply), with move generation, SAN, FEN, check / mate / draw
// detection, undo, PGN export and re-import, and perft counts from a few positions.
import { Chess } from "chess.js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function perft(c: Chess, d: number): number { if (d == 0) return 1; let n = 0; for (const m of c.moves({ verbose: true })) { c.move(m); n += perft(c, d - 1); c.undo(); } return n; }
let h = 106, plies = 0, mates = 0, draws = 0, checks = 0;
for (let g = 0; g < 2; g++) {
  const c = new Chess();
  for (let ply = 0; ply < 90 && !c.isGameOver(); ply++) {
    const ms = c.moves(); const san = ms[rnd(ms.length)]; const mv = c.move(san); plies++;
    if (c.inCheck()) checks++;
    if (ply % 16 == 0) { h = hash(h, c.fen() + mv.lan + (mv.captured ?? "") + mv.flags); const sq = mv.to; h = hash(h, String(c.get(sq)?.type) + c.isAttacked(sq, c.turn()) + c.moves({ square: sq }).length); }
    if (ply % 40 == 39) { c.undo(); c.undo(); plies -= 2; }
  }
  if (c.isCheckmate()) mates++; if (c.isDraw() || c.isStalemate() || c.isThreefoldRepetition() || c.isInsufficientMaterial()) draws++;
  c.setHeader("White", word()); c.setHeader("Black", word());
  const pgn = c.pgn({ maxWidth: 72, newline: "\n" }); h = hash(h, pgn);
  const again = new Chess(); again.loadPgn(pgn); if (again.fen() !== c.fen()) draws += 1000; h = hash(h, again.history().length + again.ascii());
}
const fens = ["r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", "8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", "rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8"];
const pf = fens.map(f => perft(new Chess(f), 2)), start = perft(new Chess(), 2);
let bad = 0; try { new Chess("8/8/8/8/8/8/8/8 w - - 0 1"); } catch (e) { bad++; } try { new Chess().move("Ke3"); } catch (e) { bad++; }
console.log("plies", plies, "mates", mates, "draws", draws, "checks", checks, "hash", h, pf.join(","), start, bad);
