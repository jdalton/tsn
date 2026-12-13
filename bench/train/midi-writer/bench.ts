// midi-writer-js: write multi-track MIDI files (notes, chords, sequences, tempo, time and key signatures, controller
// and pitch-bend events) from generated music and hash the bytes.
import MidiWriterNs from "midi-writer-js";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const MW: any = (MidiWriterNs as any).Track ? MidiWriterNs : (MidiWriterNs as any).default;
const names = ["C", "D", "E", "F", "G", "A", "B", "C#", "Eb", "F#", "Ab", "Bb"], durs = ["1", "2", "d2", "4", "d4", "8", "8t", "16", "T" + 64];
let h = 295, bytes = 0;
for (let i = 0; i < 1100; i++) {
  const tracks: any[] = [];
  for (let t = 0; t < 1 + i % 4; t++) { const tr = new MW.Track(); tr.addTrackName(word() + t).addInstrumentName(word()).setTempo(60 + rnd(140)).setTimeSignature(3 + rnd(3), 4).setKeySignature(names[rnd(7)], rnd(2) ? "major" : "minor").addEvent(new MW.ProgramChangeEvent({ instrument: rnd(128), channel: 1 + t })).addText(word()).addCopyright("(c) " + word()).addMarker(word()).addLyric(word());
    for (let n = 0; n < 30 + rnd(30); n++) { const k = rnd(6), pitch = () => names[rnd(names.length)] + (2 + rnd(5)); if (k == 0) tr.addEvent(new MW.NoteEvent({ pitch: [pitch(), pitch(), pitch()], duration: durs[rnd(durs.length)], velocity: 1 + rnd(100), channel: 1 + t })); else if (k == 1) tr.addEvent(new MW.NoteEvent({ pitch: [pitch(), pitch(), pitch(), pitch()], duration: "8", sequential: true, wait: rnd(2) ? "4" : 0, repeat: 1 + rnd(2) })); else if (k == 2) tr.addEvent(new MW.ControllerChangeEvent({ controllerNumber: rnd(120), controllerValue: rnd(128) })); else if (k == 3) tr.addEvent(new MW.PitchBendEvent({ bend: rnd(200) / 100 - 1 })); else if (k == 4) tr.addEvent(new MW.NoteEvent({ pitch: 40 + rnd(40), duration: ["4", "8", "8"], grace: rnd(2) ? pitch() : undefined })); else tr.addEvent([new MW.NoteOnEvent({ pitch: pitch(), wait: "T" + rnd(200) }), new MW.NoteOffEvent({ pitch: "C4", duration: "T" + rnd(300) })], () => ({ velocity: 50 })); }
    tracks.push(tr); }
  const w = new MW.Writer(tracks), file: Uint8Array = w.buildFile(), b64 = w.base64(); bytes += file.length; let x = 0; for (let k = 0; k < file.length; k++) x = (Math.imul(x, 31) + file[k]) | 0;
  h = hash(h, file.length + ":" + x + ":" + b64.length + ":" + b64.slice(-12) + ":" + w.dataUri().length + ":" + MW.Utils.getPitch("Eb4") + ":" + MW.Utils.numberToVariableLength(rnd(1e6)).join(","));
}
console.log("bytes", bytes, "hash", h);
