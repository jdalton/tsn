// js-chess-engine: a chess engine playing against itself from generated openings: legal move generation, making moves,
// alpha-beta search at levels 1–2, check / mate detection and FEN export.
import * as jsChessEngine from "js-chess-engine";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const { Game, move, status, moves, aiMove, getFen }: any = (jsChessEngine as any).Game ? jsChessEngine : (jsChessEngine as any).default;
let h = 216, plies = 0, mates = 0, acc = 0;
for (let g = 0; g < 20; g++) {
  const game = new Game();
  for (let k = 0; k < 6; k++) { const ms = game.moves(), froms = Object.keys(ms).sort(); if (!froms.length) break; const from = froms[rnd(froms.length)], tos = ms[from].slice().sort(), to = tos[rnd(tos.length)]; game.move(from, to); plies++; }
  for (let k = 0; k < 14; k++) { const st = game.exportJson(); if (st.isFinished) { if (st.checkMate) mates++; break; } const mv = game.aiMove(k % 3 == 0 ? 2 : 1); plies++; const from = Object.keys(mv)[0]; h = hash(h, from + mv[from]); acc += Object.keys(game.moves()).length; }
  const fen = game.exportFEN(), js = game.exportJson(), again = new Game(fen), hist = game.getHistory();
  h = hash(h, fen + ":" + js.turn + ":" + js.check + ":" + Object.keys(js.pieces).length + ":" + Object.keys(again.moves()).length + ":" + hist.length + ":" + Object.keys(moves(fen)).length + ":" + getFen(status(fen)).length);
  try { game.move("A1", "H8"); } catch (e: any) { acc++; h = hash(h, String(e.message).slice(0, 30)); }
}
console.log("plies", plies, "mates", mates, "acc", acc, "hash", h);
