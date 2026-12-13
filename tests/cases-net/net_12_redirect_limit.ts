// Redirects are followed at most 20 times; redirect: "manual" does not follow, and "error" treats any redirect as an error.
const base = "http://127.0.0.1:" + process.env.TSN_NET_HTTP;

function describe(e: unknown): string {
  if (!(e instanceof Error)) return "not an error";
  const cause = e.cause;
  const c = cause instanceof Error ? cause.name + ": " + cause.message : "no cause";
  return (e instanceof TypeError) + " " + e.name + ": " + e.message + " / " + c;
}

async function main(): Promise<void> {
  const r20 = await fetch(base + "/redirect/20");
  console.log(r20.status, r20.redirected, r20.url === base + "/echo");
  await r20.text();
  try {
    await fetch(base + "/redirect/21");
    console.log("no error?");
  } catch (e) {
    console.log(describe(e));
  }
  try {
    await fetch(base + "/loop");
    console.log("no error?");
  } catch (e) {
    console.log(describe(e));
  }

  const manual = await fetch(base + "/redirect/3", { redirect: "manual" });
  console.log(manual.status, manual.ok, manual.redirected, manual.headers.get("location"), manual.url === base + "/redirect/3", await manual.text());
  try {
    await fetch(base + "/redirect/1", { redirect: "error" });
    console.log("no error?");
  } catch (e) {
    console.log(describe(e));
  }
  // In "error" mode, requests that do not redirect work normally.
  const fine = await fetch(base + "/status/200?body=fine", { redirect: "error" });
  console.log(fine.status, await fine.text());
  const follow = await fetch(base + "/redirect/1", { redirect: "follow" });
  console.log(follow.status, follow.redirected);
  await follow.text();

  // Redirecting to a non-http(s) address.
  try {
    await fetch(base + "/redirect-to?url=" + "ftp://example.invalid/file");
    console.log("no error?");
  } catch (e) {
    console.log(describe(e));
  }
}

main();
