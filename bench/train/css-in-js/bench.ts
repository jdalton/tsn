// stylis + clsx + classnames + tailwind-merge: compile generated nested CSS (selectors, at-rules, vendor prefixes, keyframes)
// with stylis' middleware, and build / merge generated class-name lists (conditionals, arrays, objects, Tailwind conflicts).
import { compile, serialize, stringify, middleware, prefixer, rulesheet, namespace, tokenize } from "stylis";
import clsx from "clsx";
import classNames from "classnames";
import { twMerge, twJoin } from "tailwind-merge";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const props = ["display:flex", "user-select:none", "transition:all .2s ease", "transform:rotate(" + 45 + "deg)", "appearance:none", "color:red", "margin:0 auto", "background:linear-gradient(to right,#fff,#000)", "position:sticky", "mask-image:url(a.png)", "width:fit-content", "backdrop-filter:blur(4px)", "animation:spin 1s infinite", "grid-template-columns:repeat(3,1fr)", "hyphens:auto", "text-size-adjust:100%"];
function decls(): string { let s = ""; const n = 1 + rnd(5); for (let i = 0; i < n; i++) s += props[rnd(props.length)] + ";"; return s; }
function block(d: number): string { let s = decls(); const n = d > 2 ? 0 : rnd(4); for (let i = 0; i < n; i++) s += ["&:hover{" + block(d + 1) + "}", "." + word() + " &{" + decls() + "}", "& > ." + word() + ", & + " + word() + "{" + block(d + 1) + "}", "@media (min-width:" + rnd(999) + "px){" + block(d + 1) + "}", "&::placeholder{" + decls() + "}", "@supports (display:grid){&." + word() + "{" + decls() + "}}", "/* c */ :global(." + word() + "){" + decls() + "}"][rnd(7)]; return s; }
const tw = { p: ["p-1", "p-2", "px-4", "py-2", "p-[3px]", "pl-8"], c: ["text-red-500", "text-blue-600", "text-lg", "text-sm", "text-[#333]", "text-center"], bg: ["bg-white", "bg-red-100", "bg-gradient-to-r", "bg-opacity-50", "hover:bg-blue-500", "md:hover:bg-blue-700", "dark:bg-black"], l: ["flex", "grid", "block", "hidden", "inline-flex", "md:flex", "md:hidden"], m: ["m-2", "mx-auto", "-mt-4", "mt-4", "m-0", "sm:m-8"], o: ["rounded", "rounded-lg", "rounded-t-none", "border", "border-2", "border-red-500", "shadow", "shadow-lg", "w-full", "w-1/2", "h-4", "!font-bold", "font-bold", "font-normal", "custom-class"] };
function twList(): string { let s = ""; const n = 3 + rnd(12); for (let i = 0; i < n; i++) { const g = Object.values(tw)[rnd(6)]; s += g[rnd(g.length)] + " "; } return s; }
let h = 141, bytes = 0, rules = 0;
for (let i = 0; i < 5000; i++) {
  const src = "." + word() + i + "{" + block(0) + "}@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}@font-face{font-family:x;src:url(x.woff)}";
  const out: string[] = [], css = serialize(compile(src), middleware([prefixer, ...(i % 2 ? [namespace] : []), stringify, rulesheet(r => { out.push(r); })]));
  bytes += css.length; rules += out.length; h = hash(h, css); if (i % 50 == 0) h = hash(h, String(tokenize(src).length) + serialize(compile("a{b:c;d{e:f}}"), stringify));
  const on = rnd(2) == 0, sz = ["sm", "md", "lg"][rnd(3)], a = clsx("btn", { active: on, disabled: !on, ["btn-" + sz]: true }, [word(), on && "on", [null, undefined, 0, "deep-" + rnd(9)]], rnd(3) && word()), b = classNames("btn", { active: on, disabled: !on }, ["btn-" + sz, { nested: on }], on ? word() : null, 7);
  const l1 = twList(), l2 = twList(), m = twMerge(l1, on && l2, ["extra", on ? "p-0" : "m-0"], a), jn = twJoin(l1, false, null, l2);
  bytes += m.length + jn.length; h = hash(h, a + "|" + b + "|" + m + "|" + jn.length);
}
console.log("bytes", bytes, "rules", rules, "hash", h);
