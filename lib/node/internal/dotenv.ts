// Adapted from Node.js v24.22.2 src/node_dotenv.cc. See THIRD_PARTY_NOTICES.md.
import { validateString } from "./validators.ts";

function isEnvWhitespace(code: number): boolean {
  return code === 32 || code === 9 || code === 10; // space, tab, LF
}

function skipEnvWhitespace(text: string, start: number): number {
  while (isEnvWhitespace(text.charCodeAt(start))) start++;
  return start;
}

function trimEnvWhitespace(text: string): string {
  const start = skipEnvWhitespace(text, 0);
  let end = text.length;
  while (end > start && isEnvWhitespace(text.charCodeAt(end - 1))) end--;
  return text.slice(start, end);
}

function lineEnd(text: string, start: number): number {
  const newline = text.indexOf("\n", start);
  return newline === -1 ? text.length : newline;
}

// Node's map is ordered by UTF-8 bytes, which sort in Unicode code point order.
function compareEnvKeys(a: string, b: string): number {
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length;) {
    const first = a.codePointAt(i)!;
    const second = b.codePointAt(i)!;
    if (first !== second) return first - second;
    i += first > 0xffff ? 2 : 1;
  }
  return a.length - b.length;
}

export function parseEnv(content: string): Record<string, string> {
  validateString(content, "content");
  // The upstream parser takes UTF-8 input and discards all carriage returns.
  const text = trimEnvWhitespace(content.toWellFormed().replaceAll("\r", ""));
  const values = new Map<string, string>();
  let cursor = 0;

  while (cursor < text.length) {
    if (text[cursor] === "#" || text[cursor] === "\n") {
      cursor = lineEnd(text, cursor) + 1;
      continue;
    }

    const keyStart = cursor;
    while (cursor < text.length && text[cursor] !== "=" && text[cursor] !== "\n") cursor++;
    if (cursor === text.length) break;
    if (text[cursor] === "\n") {
      cursor = skipEnvWhitespace(text, cursor + 1);
      continue;
    }

    let key = trimEnvWhitespace(text.slice(keyStart, cursor));
    cursor++;
    // Node records an immediately empty value before processing the key.
    if (cursor === text.length || text[cursor] === "\n") {
      values.set(key, "");
      continue;
    }

    cursor = skipEnvWhitespace(text, cursor);
    if (key === "") continue;
    if (key.startsWith("export ")) key = trimEnvWhitespace(key.slice(7));

    const quote = text[cursor];
    const quoted = quote === '"' || quote === "'" || quote === "`";
    if (quoted) {
      const closingQuote = text.indexOf(quote, cursor + 1);
      if (closingQuote !== -1) {
        let value = text.slice(cursor + 1, closingQuote);
        if (quote === '"') value = value.replaceAll("\\n", "\n");
        values.set(key, value);
        cursor = lineEnd(text, closingQuote + 1) + 1;
        continue;
      }
    }

    const end = lineEnd(text, cursor);
    let value = text.slice(cursor, end);
    if (!quoted) {
      const comment = value.indexOf("#");
      if (comment !== -1) value = value.slice(0, comment);
      value = trimEnvWhitespace(value);
    }
    // With no closing quote, the opening quote and the rest of the line are literal.
    values.set(key, value);
    cursor = skipEnvWhitespace(text, end + 1);
  }

  const result: Record<string, string> = {};
  const keys = Array.from(values.keys()).sort(compareEnvKeys);
  // Ordinary property assignment preserves Node's behavior for inherited setters.
  for (const key of keys) Reflect.set(result, key, values.get(key)!);
  return result;
}
