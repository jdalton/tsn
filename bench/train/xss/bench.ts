// xss (js-xss): sanitize generated HTML with hostile bits (script tags, event handlers, javascript: URLs, style attributes, odd
// casing, comments) under the default white list, a custom white list with tag / attribute hooks, and a strip-all policy.
import xss from "xss";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const bad = ["<script>alert(" + 1 + ")</script>", "<img src=x onerror=alert(1)>", "<a href=\"javascript:alert('x')\">go</a>", "<div style=\"background:url(javascript:1);color:red;position:fixed\">s</div>", "<IMG SRC=\"jav&#x09;ascript:alert(1);\">", "<iframe src=//evil></iframe>",
  "<svg onload=alert(1)>", "<!-- comment <b>x</b> -->", "<a href=\"data:text/html;base64,PHNjcmlwdD4=\">d</a>", "<p onclick='x()' class=ok title=\"t\">", "<b <script>x</script>>", "<style>body{}</style>", "<a href=\"//ok.example/p?q=1&r=2\" target=_blank>ok</a>", "&lt;escaped&gt; &amp; fine"];
function html(): string { let s = ""; const n = 8 + rnd(20); for (let i = 0; i < n; i++) s += rnd(3) == 0 ? bad[rnd(bad.length)] : rnd(2) == 0 ? "<p class=\"" + word() + "\">" + word() + " <strong>" + word() + "</strong> <em>" + word() + "</em></p>" : "<a href=\"https://example.com/" + word() + "\" title='" + word() + "'>" + word() + "</a> <img src=\"/i/" + word() + ".png\" alt=\"" + word() + "\" width=" + rnd(500) + "><br/>"; return s; }
let hooks = 0;
const custom = new xss.FilterXSS({ whiteList: { a: ["href", "title", "data-id"], p: ["class"], b: [], img: ["src", "alt"], div: ["style"] }, css: { whiteList: { color: true, "font-size": /^\d+px$/ } },
  onTag: (tag: string, _html: string, o: any) => { hooks++; if (tag === "strong" && !o.isClosing) return "<b>"; if (tag === "strong") return "</b>"; return undefined; },
  onIgnoreTagAttr: (_tag: string, name: string, value: string) => { hooks++; if (name.startsWith("data-")) return name + "=\"" + xss.escapeAttrValue(value) + "\""; return undefined; },
  safeAttrValue: (tag: string, name: string, value: string, css: any) => (name === "href" && value.startsWith("//") ? "https:" + value : xss.safeAttrValue(tag, name, value, css)), stripIgnoreTagBody: ["script", "style"], allowCommentTag: false });
const strip = new xss.FilterXSS({ whiteList: {}, stripIgnoreTag: true, stripIgnoreTagBody: ["script"] });
let h = 74, bytes = 0;
for (let i = 0; i < 2500; i++) {
  const src = html();
  const a = xss(src), b = custom.process(src + "<a data-id=\"" + i + "\" data-x='<q>' href=//cdn.example/x>z</a>"), c = strip.process(src);
  bytes += a.length + b.length + c.length; h = hash(hash(hash(h, a), b), c);
}
console.log("bytes", bytes, "hooks", hooks, "hash", h, Object.keys(xss.getDefaultWhiteList()).length);
