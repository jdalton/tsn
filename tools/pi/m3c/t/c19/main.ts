// Replacing return() on an async generator object, keeping the original bound (openai's core/streaming.ts: `const close =
// messages.return.bind(messages); messages.return = (value) => { …; return close(value); }`): an early exit from for await calls the
// replacement, which runs the generator's own return (its finally block); a full iteration never calls it.
async function* source(tag: string): AsyncGenerator<number, void, unknown> {
  try {
    yield 1;
    yield 2;
    yield 3;
  } finally {
    console.log(tag, "finally");
  }
}

function wrap(tag: string): AsyncGenerator<number, void, unknown> {
  const messages = source(tag);
  const close = messages.return.bind(messages);
  messages.return = (value) => {
    console.log(tag, "return called");
    return close(value);
  };
  return messages;
}

async function main() {
  for await (const v of wrap("full")) console.log("full", v);
  for await (const v of wrap("early")) {
    console.log("early", v);
    if (v === 2) break;
  }
  const m = wrap("direct");
  console.log((await m.next()).value);
  const r = await m.return(undefined);
  console.log(r.done, r.value);
}
main();
