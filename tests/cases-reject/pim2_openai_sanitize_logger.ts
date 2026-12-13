// 期望运行时报错：[REDACTED]
// 编译环境：TSN_STRICT_UNSUPPORTED=0
// (Compiled in the body-level mode because #sanitizeLogValue's object walk has constructs tsn does not support yet; this driver never
// reaches them. The expected stdout is Node's; the checked text is in the sanitized output.)
// Interim patch #9 of the openai SDK (lib/npm/_src/openai/PATCHES.md): #sanitizeLogger as a plain Logger instead of a Proxy facade.
// The logger helpers are copied from client.ts (#isSensitiveLogKey, #sanitizeLogValue, the patched #sanitizeLogger); the driver logs
// through console and through a custom logger with string / number / boolean arguments. Node's output for the upstream Proxy version
// is the same (checked when the patch was made). Object arguments are not covered: #sanitizeLogValue walks them by reflection, which
// tsn does not support yet (inside the SDK's try, so they come out as [REDACTED]).

type LogFn = (message: string, ...rest: unknown[]) => void;
type Logger = { error: LogFn; warn: LogFn; info: LogFn; debug: LogFn };
class OpenAI {
  static #sanitizedLoggers = new globalThis.WeakSet<Logger>();
  logger: Logger;
  constructor(logger?: Logger) {
    this.logger = this.#sanitizeLogger(logger ?? console);
  }
  #isSensitiveLogKey(key: string): boolean {
    const normalized = key.replace(/[^a-z0-9]/gi, '').toLowerCase();
    if (
      /authorization|authentication|cookie|session|signature|assertion|connectionstring|devicecode|codeverifier|accountkey|mtlskey|proxyauth|^(?:auth|key|sig|sas|jwt|bearer|pfx|p12)$|(?:sid|token|secret|password|passwd|pwd|credential|passphrase|apikey|accesskey|privatekey|username)s?$/.test(
        normalized,
      )
    ) {
      return true;
    }
    // Search the normalized alphanumeric key once per part, rather than retrying
    // a greedy suffix search at every occurrence of a credential prefix.
    const prefix =
      /api|access|secret|private|security|refresh|id|bearer|aws|azure|openai|admin|client|proxy|auth/.exec(
        normalized,
      );
    return (
      prefix !== null &&
      /key|token|secret|password|passwd|pwd|credential|auth/.test(
        normalized.slice(prefix.index + prefix[0].length),
      )
    );
  }

  #sanitizeLogValue(value: unknown, seen: WeakMap<object, unknown>): unknown {
    const maxDepth = 64;
    const maxValues = 4096;
    const redactString = (entry: string): string =>
      entry
        // Leave the scheme outside the match: an optional scheme retries its
        // entire tail at every letter in a long resource ID.
        .replace(/(\/\/)([^/\s?#]*@)(?=[^/\s?#]+)/g, '$1[REDACTED]@')
        .replace(/(^|[\s/])([^/\s]+)/g, (match, prefix: string, token: string) => {
          // Scan each bare proxy token once. A slash only permits a later '(' or
          // '=' boundary; otherwise the token must start the string or follow whitespace.
          const start = prefix === '/' ? token.search(/[=(]/) + 1 : 0;
          if (prefix === '/' && start === 0) return match;
          const colon = token.indexOf(':', start + 1);
          let at = token.length - 2;
          while (at >= 0 && (token[at] !== '@' || token[at + 1] === '@')) at--;
          return colon >= 0 && at > colon
            ? `${prefix}${token.slice(0, start)}[REDACTED]${token.slice(at)}`
            : match;
        })
        .replace(/(^|[\s,;])([a-z][a-z0-9_-]*)(\s*:\s*)([^\r\n,;]+)/gi, (match, prefix, key, separator) =>
          this.#isSensitiveLogKey(key) ? `${prefix}${key}${separator}[REDACTED]` : match,
        )
        .replace(/(^|[?&#;])([^=&;\s?#/]+)=([^&;\s#]+)/g, (match, separator, key) => {
          let decoded = key;
          try {
            decoded = globalThis.decodeURIComponent(key);
          } catch {}
          return this.#isSensitiveLogKey(decoded) ? `${separator}${key}=[REDACTED]` : match;
        });
    const getLogString = (entry: unknown): string | undefined => {
      try {
        return globalThis.String.prototype.valueOf.call(entry);
      } catch {
        return undefined;
      }
    };
    const isSensitiveLogLabel = (entry: unknown): boolean => {
      const label = getLogString(entry);
      if (label !== undefined) return this.#isSensitiveLogKey(label);
      try {
        return entry instanceof globalThis.String;
      } catch {
        return true;
      }
    };

    type PendingLogValue = {
      value: unknown;
      depth: number;
      assign: (sanitized: unknown) => void;
    };
    type LogPropertyDescriptor = {
      descriptor: PropertyDescriptor | undefined;
      failed: boolean;
    };
    const pending: PendingLogValue[] = [];
    const pendingMaps: Array<{
      map: Map<unknown, unknown>;
      entries: Array<[unknown, unknown]>;
    }> = [];
    let sanitizedValue: unknown;

    const getOwnLogDescriptor = (entry: object, key: PropertyKey): LogPropertyDescriptor => {
      try {
        return {
          descriptor: globalThis.Object.getOwnPropertyDescriptor(entry, key),
          failed: false,
        };
      } catch {
        return { descriptor: undefined, failed: true };
      }
    };

    const enqueue = (entry: unknown, depth: number, assign: (sanitized: unknown) => void): void => {
      if (depth > maxDepth || pending.length >= maxValues) {
        assign('[REDACTED]');
        return;
      }
      pending.push({ value: entry, depth, assign });
    };

    enqueue(value, 0, (entry) => {
      sanitizedValue = entry;
    });

    for (let cursor = 0; cursor < pending.length; cursor += 1) {
      const { value: current, depth, assign } = pending[cursor]!;

      if (typeof current === 'string') {
        assign(redactString(current));
        continue;
      }
      // Functions can carry inspection hooks; symbols can expose secret descriptions.
      if (typeof current === 'function' || typeof current === 'symbol') {
        assign('[REDACTED]');
        continue;
      }
      if (typeof current !== 'object' || current === null) {
        assign(current);
        continue;
      }

      const previous = seen.get(current);
      if (previous !== undefined) {
        assign(previous);
        continue;
      }

      // Brand checks and native operations can throw for caller-provided proxies.
      try {
        const boxedString = getLogString(current);
        if (boxedString !== undefined) {
          const sanitized = new globalThis.String(redactString(boxedString));
          seen.set(current, sanitized);
          assign(sanitized);
          continue;
        }
        // Proxies and counterfeit String objects cannot expose their native payload.
        // Do not let their indexed characters bypass whole-string redaction.
        if (current instanceof globalThis.String) {
          seen.set(current, '[REDACTED]');
          assign('[REDACTED]');
          continue;
        }

        const RuntimeHeaders = globalThis.Headers;
        if (typeof RuntimeHeaders === 'function' && current instanceof RuntimeHeaders) {
          const sanitized = new RuntimeHeaders();
          seen.set(current, sanitized);
          assign(sanitized);
          RuntimeHeaders.prototype.forEach.call(current, (entry: string, key: string) => {
            sanitized.set(key, this.#isSensitiveLogKey(key) ? '[REDACTED]' : redactString(entry));
          });
          continue;
        }

        if (current instanceof URL) {
          const sanitized = new URL(URL.prototype.toString.call(current));
          seen.set(current, sanitized);
          assign(sanitized);
          if (sanitized.username) sanitized.username = '[REDACTED]';
          if (sanitized.password) sanitized.password = '[REDACTED]';
          for (const [key] of sanitized.searchParams) {
            if (this.#isSensitiveLogKey(key)) sanitized.searchParams.set(key, '[REDACTED]');
          }
          if (sanitized.hash) sanitized.hash = redactString(sanitized.hash);
          continue;
        }

        if (Array.isArray(current)) {
          const lengthDescriptor = getOwnLogDescriptor(current, 'length');
          if (
            lengthDescriptor.failed ||
            !lengthDescriptor.descriptor ||
            !('value' in lengthDescriptor.descriptor) ||
            typeof lengthDescriptor.descriptor.value !== 'number'
          ) {
            seen.set(current, '[REDACTED]');
            assign('[REDACTED]');
            continue;
          }

          const sanitized: unknown[] = [];
          seen.set(current, sanitized);
          assign(sanitized);
          const limit = Math.min(lengthDescriptor.descriptor.value, maxValues);
          const firstDescriptor = getOwnLogDescriptor(current, '0');
          const firstKey =
            !firstDescriptor.failed && firstDescriptor.descriptor && 'value' in firstDescriptor.descriptor
              ? firstDescriptor.descriptor.value
              : undefined;
          for (let index = 0; index < limit; index += 1) {
            const property = index === 0 ? firstDescriptor : getOwnLogDescriptor(current, `${index}`);
            if (property.failed) {
              sanitized[index] = '[REDACTED]';
              continue;
            }
            const descriptor = property.descriptor;
            if (!descriptor?.enumerable) continue;
            if (
              index === 1 &&
              (firstDescriptor.failed ||
                (firstDescriptor.descriptor && !('value' in firstDescriptor.descriptor)) ||
                isSensitiveLogLabel(firstKey))
            ) {
              sanitized[index] = '[REDACTED]';
              continue;
            }
            if (!('value' in descriptor)) {
              sanitized[index] = '[REDACTED]';
              continue;
            }
            enqueue(descriptor.value, depth + 1, (entry) => {
              sanitized[index] = entry;
            });
          }
          sanitized.length = limit;
          if (lengthDescriptor.descriptor.value > limit) sanitized[limit] = '[REDACTED]';
          continue;
        }

        if (current instanceof globalThis.Map) {
          const sanitized = new globalThis.Map<unknown, unknown>();
          const entries: Array<[unknown, unknown]> = [];
          pendingMaps.push({ map: sanitized, entries });
          seen.set(current, sanitized);
          assign(sanitized);
          globalThis.Map.prototype.forEach.call(current, (entry: unknown, key: unknown) => {
            const pair: [unknown, unknown] = ['[REDACTED]', '[REDACTED]'];
            entries.push(pair);
            enqueue(key, depth + 1, (safeKey) => {
              // Unsupported values must not expose the original object as a key.
              if (
                typeof safeKey !== 'function' &&
                typeof safeKey !== 'symbol' &&
                !(typeof key === 'object' && key !== null && safeKey === key)
              ) {
                pair[0] = safeKey;
              }
            });
            if (isSensitiveLogLabel(key)) {
              return;
            }
            enqueue(entry, depth + 1, (safeEntry) => {
              pair[1] = safeEntry;
            });
          });
          continue;
        }

        if (current instanceof globalThis.Set) {
          const sanitized = new globalThis.Set<unknown>();
          seen.set(current, sanitized);
          assign(sanitized);
          globalThis.Set.prototype.forEach.call(current, (entry: unknown) => {
            enqueue(entry, depth + 1, (safeEntry) => {
              sanitized.add(safeEntry);
            });
          });
          continue;
        }

        if (current instanceof globalThis.Date) {
          assign(new globalThis.Date(globalThis.Date.prototype.getTime.call(current)));
          continue;
        }

        const RuntimeReadableStream = (globalThis as any).ReadableStream;
        if (
          (typeof RuntimeReadableStream === 'function' && current instanceof RuntimeReadableStream) ||
          current instanceof globalThis.ArrayBuffer ||
          globalThis.ArrayBuffer.isView(current)
        ) {
          // Opaque payloads may carry credentials or custom inspection hooks.
          // Redact their log representation without reading or consuming them.
          seen.set(current, '[REDACTED]');
          assign('[REDACTED]');
          continue;
        }

        let keys: PropertyKey[];
        try {
          keys = globalThis.Reflect.ownKeys(current);
        } catch {
          seen.set(current, '[REDACTED]');
          assign('[REDACTED]');
          continue;
        }

        const sanitized: Record<string, unknown> = {};
        seen.set(current, sanitized);
        assign(sanitized);
        for (const key of keys) {
          if (typeof key !== 'string') continue;
          const property = getOwnLogDescriptor(current, key);
          if (property.failed) {
            sanitized[key] = '[REDACTED]';
            continue;
          }
          const descriptor = property.descriptor;
          if (!descriptor?.enumerable) continue;
          if (this.#isSensitiveLogKey(key)) {
            sanitized[key] = '[REDACTED]';
            continue;
          }
          if (!('value' in descriptor)) {
            sanitized[key] = '[REDACTED]';
            continue;
          }
          enqueue(descriptor.value, depth + 1, (safeEntry) => {
            sanitized[key] = safeEntry;
          });
        }
      } catch {
        seen.set(current, '[REDACTED]');
        assign('[REDACTED]');
      }
    }

    // Populate in input order after both keys and values have been sanitized.
    // Budget fallbacks can assign immediately while earlier entries are queued.
    for (const { map, entries } of pendingMaps) {
      for (const [key, entry] of entries) map.set(key, entry);
    }

    return sanitizedValue;
  }
  #sanitizeLogger(logger: Logger): Logger {
    if (OpenAI.#sanitizedLoggers.has(logger)) return logger;

    // tsn patch (interim, PATCHES.md #9): a plain Logger whose four levels sanitize their arguments and call the wrapped logger,
    // instead of upstream's Proxy facade over `Object.create(null)` (get: Reflect.get / Reflect.apply, set: Reflect.set).
    const level =
      (name: 'debug' | 'info' | 'warn' | 'error') =>
      (message: string, ...rest: unknown[]): void => {
        const seen = new WeakMap<object, unknown>();
        const clean = [message, ...rest].map((entry) => this.#sanitizeLogValue(entry, seen));
        logger[name](clean[0] as string, ...clean.slice(1));
      };
    const sanitized: Logger = { debug: level('debug'), info: level('info'), warn: level('warn'), error: level('error') };
    OpenAI.#sanitizedLoggers.add(sanitized);
    return sanitized;
  }
}
const lines: string[] = [];
const custom: Logger = {
  error: (m, ...r) => lines.push(`E ${m} ${JSON.stringify(r)}`),
  warn: (m, ...r) => lines.push(`W ${m} ${JSON.stringify(r)}`),
  info: (m, ...r) => lines.push(`I ${m} ${JSON.stringify(r)}`),
  debug: (m, ...r) => lines.push(`D ${m} ${JSON.stringify(r)}`),
};
for (const c of [new OpenAI(), new OpenAI(custom)]) {
  c.logger.info("request https://user:pass@example.com/v1?api_key=abc&x=1", "authorization: Bearer sk-1", 7);
  c.logger.debug("token: abc123, mode: fast", 42, true);
  c.logger.warn("plain warning", "Cookie: a=b");
  c.logger.error("failed /v1/files?token=t&ok=1", "password=p;user=u", false);
  c.logger.info("no extra arguments");
}
for (const l of lines) console.log(l);
