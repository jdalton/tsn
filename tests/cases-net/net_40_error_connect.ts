// Unreachable, or the domain does not exist: fetch throws TypeError "fetch failed", with the reason in cause.
const closed = "http://127.0.0.1:" + process.env.TSN_NET_CLOSED;

async function attempt(label: string, url: string): Promise<void> {
  try {
    const res = await fetch(url);
    console.log(label, "ok?", res.status);
  } catch (e) {
    if (!(e instanceof TypeError)) {
      console.log(label, "not a TypeError");
      return;
    }
    console.log(label, e.name, e.message);
    const cause = e.cause;
    if (cause instanceof Error) {
      console.log("  cause:", cause.name, cause.message.replace(/:\d+$/, ":PORT"));
      console.log("  code:", (cause as NodeJS.ErrnoException).code);
    } else {
      console.log("  no cause");
    }
  }
}

async function main(): Promise<void> {
  await attempt("refused", closed + "/");
  await attempt("refused again", closed + "/path?x=1");
  await attempt("dns", "http://no-such-host-tsn-test.invalid/");
  await attempt("dns https", "https://another-missing-host.invalid/x");
  await attempt("bad port", "http://127.0.0.1:22/");
  await attempt("unknown scheme", "ftp://127.0.0.1/file");
  await attempt("unknown scheme 2", "file:///etc/hostname");
  // After an error, other requests work normally.
  const ok = await fetch("http://127.0.0.1:" + process.env.TSN_NET_HTTP + "/status/200?body=alive");
  console.log(await ok.text());
}

main();
