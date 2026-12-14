// Package metadata keeps source order, including repeated keys in condition maps.
export type Json = null | boolean | number | string | Json[] | JsonObject;

export interface JsonEntry {
  key: string;
  value: Json;
}

export class JsonObject {
  readonly entries: JsonEntry[] = [];

  get(key: string): Json | undefined {
    for (let i = this.entries.length - 1; i >= 0; i--) {
      const entry = this.entries[i];
      if (entry.key === key) return entry.value;
    }
    return undefined;
  }
}

export function asObject(value: Json | undefined): JsonObject | undefined {
  return value !== undefined && value !== null && typeof value === "object" && !Array.isArray(value)
    ? value
    : undefined;
}

class Reader {
  private at = 0;

  private readonly text: string;

  constructor(text: string) {
    this.text = text;
  }

  parse(): Json | undefined {
    while (this.text[this.at] === "\uFEFF") this.at++;
    const value = this.value();
    this.space();
    return this.at === this.text.length ? value : undefined;
  }

  private space(): void {
    for (;;) {
      const c = this.text[this.at];
      if (c !== " " && c !== "\t" && c !== "\n" && c !== "\r") return;
      this.at++;
    }
  }

  private value(): Json | undefined {
    this.space();
    switch (this.text[this.at]) {
      case "{": return this.object();
      case "[": return this.array();
      case '"': return this.string();
      case "t":
        if (this.text.startsWith("true", this.at)) {
          this.at += 4;
          return true;
        }
        return undefined;
      case "f":
        if (this.text.startsWith("false", this.at)) {
          this.at += 5;
          return false;
        }
        return undefined;
      case "n":
        if (this.text.startsWith("null", this.at)) {
          this.at += 4;
          return null;
        }
        return undefined;
      default: return this.number();
    }
  }

  private object(): JsonObject | undefined {
    this.at++;
    const object = new JsonObject();
    this.space();
    if (this.text[this.at] === "}") {
      this.at++;
      return object;
    }
    for (;;) {
      this.space();
      const key = this.string();
      if (key === undefined) return undefined;
      this.space();
      if (this.text[this.at++] !== ":") return undefined;
      const value = this.value();
      if (value === undefined) return undefined;
      object.entries.push({ key, value });
      this.space();
      const next = this.text[this.at++];
      if (next === "}") return object;
      if (next !== ",") return undefined;
    }
  }

  private array(): Json[] | undefined {
    this.at++;
    const items: Json[] = [];
    this.space();
    if (this.text[this.at] === "]") {
      this.at++;
      return items;
    }
    for (;;) {
      const value = this.value();
      if (value === undefined) return undefined;
      items.push(value);
      this.space();
      const next = this.text[this.at++];
      if (next === "]") return items;
      if (next !== ",") return undefined;
    }
  }

  private string(): string | undefined {
    if (this.text[this.at++] !== '"') return undefined;
    let out = "";
    let start = this.at;
    while (this.at < this.text.length) {
      const c = this.text[this.at++];
      if (c === '"') return (out + this.text.slice(start, this.at - 1)).toWellFormed();
      if (c !== "\\") continue;
      out += this.text.slice(start, this.at - 1);
      const escaped = this.text[this.at++];
      if (escaped === undefined) return undefined;
      switch (escaped) {
        case "n": out += "\n"; break;
        case "t": out += "\t"; break;
        case "r": out += "\r"; break;
        case "b": out += "\b"; break;
        case "f": out += "\f"; break;
        case "u": {
          const hex = this.text.slice(this.at, this.at + 4);
          if (hex.length !== 4 || !/^\+?[0-9a-fA-F]+$/.test(hex)) return undefined;
          out += String.fromCharCode(parseInt(hex, 16));
          this.at += 4;
          break;
        }
        default: {
          // The Rust reader treats an unknown escape as its first UTF-8 byte.
          const point = this.text.codePointAt(this.at - 1) ?? 0;
          if (point < 0x80) out += escaped;
          else if (point < 0x800) out += String.fromCharCode(0xc0 | (point >> 6)) + "\uFFFD";
          else if (point < 0x10000) out += String.fromCharCode(0xe0 | (point >> 12)) + "\uFFFD\uFFFD";
          else {
            out += String.fromCharCode(0xf0 | (point >> 18)) + "\uFFFD\uFFFD\uFFFD";
            this.at++;
          }
        }
      }
      start = this.at;
    }
    return undefined;
  }

  private number(): number | undefined {
    const start = this.at;
    while (this.at < this.text.length && "-+.eE0123456789".includes(this.text[this.at])) this.at++;
    if (this.at === start) return undefined;
    const value = Number(this.text.slice(start, this.at));
    return Number.isNaN(value) ? undefined : value;
  }
}

export function parseJson(text: string): Json | undefined {
  return new Reader(text).parse();
}
