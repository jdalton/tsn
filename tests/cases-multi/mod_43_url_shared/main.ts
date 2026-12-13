// Tests URL used across modules: one module builds addresses, one uses URL only in types, and the main module ties them together.
import { endpoint, API_BASE } from "./config.ts";
import { describe, sameSite } from "./report.ts";
import type { Link } from "./report.ts";

const users = endpoint("users", { limit: "5" });
const docs = new URL("https://docs.example.com/guide#intro");
console.log(describe(users));
console.log(describe(docs));
console.log(sameSite(users, API_BASE), sameSite(users, docs));

const links: Link[] = [
  { label: "用户", target: users },
  { label: "文档", target: docs },
];
for (const l of links) console.log(l.label, l.target.host, l.target instanceof URL);
API_BASE.searchParams.set("key", "k1");
console.log(endpoint("items", {}).href);
