// HTTPS where the server uses a self-signed certificate: validation fails, fetch throws TypeError "fetch failed", and the code in cause explains why.
const bad = "https://127.0.0.1:" + process.env.TSN_NET_HTTPS_BAD;
const good = "https://127.0.0.1:" + process.env.TSN_NET_HTTPS;

async function attempt(label: string, url: string): Promise<void> {
  try {
    const res = await fetch(url);
    console.log(label, "ok", res.status);
    await res.text();
  } catch (e) {
    if (!(e instanceof TypeError)) {
      console.log(label, "not a TypeError");
      return;
    }
    const cause = e.cause;
    // cause's message differs across Node versions (newer versions add an extra hint at the end), so only code is checked.
    console.log(label, e.name, e.message, cause instanceof Error ? (cause as NodeJS.ErrnoException).code : "no cause");
  }
}

async function main(): Promise<void> {
  await attempt("self-signed", bad + "/echo");
  await attempt("self-signed again", bad + "/status/200");
  await attempt("trusted", good + "/status/200");
  // Connecting to an https port with http: the server rejects it and the connection is closed.
  try {
    await fetch("http://127.0.0.1:" + process.env.TSN_NET_HTTPS + "/echo");
    console.log("no error?");
  } catch (e) {
    console.log("http to https port:", (e as Error).name, (e as Error).message);
  }
}

main();
