// tonal + midi-file: music theory over generated input (notes, intervals, chords, scales, keys, progressions,
// transposition) and MIDI files written and parsed back. (With WAV files through wavefile: ../_fail/wavefile.)
import { Note, Interval, Chord, Scale, Key, Progression, Midi, ChordType, Range, RomanNumeral, AbcNotation, Collection, Mode, Pcset } from "tonal";
import midiNs from "midi-file";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const midi: any = (midiNs as any).default ?? midiNs;
const pcs = ["C", "C#", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"], ivs = ["2m", "2M", "3m", "3M", "4P", "5P", "6m", "7m", "8P", "-3M", "9M"], scales = ["major", "minor", "dorian", "lydian", "mixolydian", "harmonic minor", "melodic minor", "major pentatonic", "blues", "whole tone"], ctypes = ["maj7", "m7", "7", "m7b5", "dim7", "sus4", "maj9", "13", "m", "aug", "6", "m9"];
const sum = (u: Uint8Array | number[]) => { let s = 0; for (let i = 0; i < u.length; i++) s = (Math.imul(s, 31) + u[i]) | 0; return s; };
let h = 214, acc = 0, bytes = 0;
for (let i = 0; i < 5000; i++) {
  const pc = pcs[rnd(pcs.length)], n = pc + (2 + rnd(5)), iv = ivs[rnd(ivs.length)], sc = Scale.get(pc + " " + scales[rnd(scales.length)]), ch = Chord.get(pc + ctypes[rnd(ctypes.length)]), m = Note.midi(n)!;
  let s = Note.transpose(n, iv) + Note.simplify(Note.transpose(n, iv)) + Note.enharmonic(n) + Note.freq(n)!.toFixed(2) + Note.fromMidi(m + rnd(24)) + Interval.distance(n, Note.transpose(n, iv)) + Interval.semitones(iv) + Interval.invert(iv) + Interval.add(iv, "3m") + Midi.midiToNoteName(m, { sharps: i % 2 == 0 }) + Note.sortedNames(["E4", n, "C3", "G#2"]).join("");
  s += "|" + sc.notes.join("") + sc.intervals.length + sc.chroma + ch.notes.join("") + ch.quality + ch.aliases.length + Chord.detect(ch.notes.slice(0, 4)).slice(0, 2).join(",") + Scale.scaleChords(sc.name).length + Chord.chordScales(ch.name).length + Pcset.isSubsetOf(sc.notes)(ch.notes) + Mode.get(["ionian", "aeolian", "phrygian"][i % 3]).triad + Collection.shuffle([1, 2, 3], () => 0.3).join("");
  if (i % 5 == 0) { const k = i % 2 ? Key.majorKey(pc) : Key.minorKey(pc), chords = (k as any).chords ?? (k as any).natural.chords, prog = Progression.fromRomanNumerals(pc, ["I", "IIm7", "V7", "VIm", "bVII"]), rn = Progression.toRomanNumerals(pc, [pc + "maj7", Note.transpose(pc, "5P") + "7"]); s += "|" + chords.join(",") + prog.join(",") + rn.join(",") + Range.chromatic([pc + "3", pc + "4"], { sharps: true }).length + RomanNumeral.get("bVII").interval + AbcNotation.scientificToAbcNotation(n) + ChordType.all().length; }
  acc += s.length; h = hash(h, s);
  if (i % 100 == 0) { const track: any[] = [{ deltaTime: 0, type: "trackName", meta: true, text: word() }, { deltaTime: 0, type: "setTempo", meta: true, microsecondsPerBeat: 400000 + rnd(200000) }, { deltaTime: 0, type: "timeSignature", meta: true, numerator: 4, denominator: 4, metronome: 24, thirtyseconds: 8 }, { deltaTime: 0, type: "programChange", channel: 0, programNumber: rnd(100) }]; for (const nn of sc.notes.concat(ch.notes)) { const mm = Note.midi(nn + "4") ?? 60; track.push({ deltaTime: rnd(200), type: "noteOn", channel: 0, noteNumber: mm, velocity: 40 + rnd(80) }, { deltaTime: 120 + rnd(480), type: "noteOff", channel: 0, noteNumber: mm, velocity: 0 }, { deltaTime: 0, type: "controller", channel: 0, controllerType: 7, value: rnd(128) }); if (rnd(4) == 0) track.push({ deltaTime: 10, type: "pitchBend", channel: 0, value: rnd(8000) - 4000 }); } track.push({ deltaTime: 0, type: "endOfTrack", meta: true });
    const out = midi.writeMidi({ header: { format: 1, numTracks: 2, ticksPerBeat: 480 }, tracks: [track, track.slice(0, 5).concat([track[track.length - 1]])] }), back = midi.parseMidi(Uint8Array.from(out)); bytes += out.length; h = hash(h, sum(out) + ":" + back.tracks[0].length + ":" + back.header.ticksPerBeat + ":" + back.tracks[0][1].microsecondsPerBeat + ":" + back.tracks[0].filter((e: any) => e.type == "noteOn").length); }
}
console.log("acc", acc, "bytes", bytes, "hash", h);
