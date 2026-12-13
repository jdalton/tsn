// Tests addresses without a host (mailto:, data:, tel:, javascript:, urn:): the path is one whole string, not segmented or simplified.
function show(s: string): void {
  const u = new URL(s);
  console.log(u.protocol, "|", u.pathname, "|", u.search, "|", u.hash, "|", "host=[" + u.host + "]");
}

show("mailto:alice@example.com");
show("mailto:alice@example.com,bob@example.com?subject=Hello%20there&body=Hi");
show("tel:+86-10-1234-5678");
show("data:text/plain;charset=utf-8,Hello%2C%20World!");
show("data:text/html,<h1>Hi</h1>#frag");
show("javascript:alert('x')");
show("urn:isbn:9780141036144");
show("about:blank");
show("custom:a/../b/./c");
show("custom:has space?and query#and hash");
show("custom:中文路径");
show("sms:+15550100?body=on%20my%20way");

// On these addresses, changing the path, host, port, or username has no effect; the query and fragment can be changed.
const m = new URL("mailto:team@example.com?subject=old");
m.pathname = "other@example.com";
m.host = "example.org";
m.port = "25";
m.username = "u";
console.log(m.href);
m.searchParams.set("subject", "新 主题");
m.searchParams.append("cc", "boss@example.com");
m.hash = "x";
console.log(m.href);
m.search = "";
m.hash = "";
console.log(m.href);

// Relative URLs cannot resolve against these addresses (only the fragment works).
const base = "mailto:team@example.com";
console.log(URL.canParse("other", base), URL.canParse("/other", base), URL.canParse("?x", base), URL.canParse("#frag", base));
console.log(new URL("#frag", base).href);

// Extract the recipient from a mailto link.
function recipients(link: string): string[] {
  const u = new URL(link);
  if (u.protocol !== "mailto:") return [];
  return u.pathname.split(",");
}
console.log(recipients("mailto:a@x.io,b@y.io?subject=s").join(" & "), recipients("http://x/").length);
