export {};
// dtf-tz: Intl.DateTimeFormat().resolvedOptions().timeZone works under any host LANG / LC_ALL / LC_MESSAGES
// (matching Node 24.22.2 for TZ=Asia/Shanghai, TZ=UTC, and unset TZ), while actual date formatting under a
// non-en-US default locale still fails loudly (ERR_TSN_UNSUPPORTED) on .format / .formatToParts / .formatRange /
// .formatRangeToParts / Date.prototype.toLocale*String, and explicit unsupported locales still fail eagerly.
import { spawnSync } from "node:child_process";
import * as path from "node:path";

const mode = process.env.V2_DTFTZ_MODE;

if (mode === "tz-check") {
  const ro1 = Intl.DateTimeFormat().resolvedOptions();
  const ro2 = new Intl.DateTimeFormat().resolvedOptions();
  const ro3 = new Intl.DateTimeFormat([]).resolvedOptions();
  const roExplicitTz = new Intl.DateTimeFormat(undefined, { timeZone: "America/New_York" }).resolvedOptions();
  const enFmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(0));
  console.log(JSON.stringify({
    tz1: ro1.timeZone,
    tz2: ro2.timeZone,
    tz3: ro3.timeZone,
    explicitTz: roExplicitTz.timeZone,
    hasLocale: typeof ro1.locale === "string" && ro1.locale.length > 0,
    cal: ro1.calendar,
    ymd: [ro1.year, ro1.month, ro1.day],
    enFmt,
  }));
} else if (mode === "en-format-ok") {
  const dtf = new Intl.DateTimeFormat();
  const ro = dtf.resolvedOptions();
  const s = dtf.format(new Date(0));
  const parts = dtf.formatToParts(new Date(0)).map((p) => `${p.type}:${p.value}`).join("|");
  const tls = new Date(0).toLocaleString(undefined, { timeZone: "UTC" });
  console.log(JSON.stringify({ tz: ro.timeZone, locale: ro.locale, s, parts, tls }));
} else if (mode === "fmt-call") {
  console.log(new Intl.DateTimeFormat().format(new Date(0)));
} else if (mode === "fmt-bound") {
  const dtf = new Intl.DateTimeFormat();
  const tz = dtf.resolvedOptions().timeZone;
  const fn = dtf.format;
  console.log("before-bound " + tz);
  console.log(fn(new Date(0)));
} else if (mode === "fmt-parts") {
  console.log(JSON.stringify(new Intl.DateTimeFormat().formatToParts(new Date(0))));
} else if (mode === "fmt-range") {
  console.log(new Intl.DateTimeFormat().formatRange(new Date(0), new Date(86400000)));
} else if (mode === "fmt-range-parts") {
  console.log(JSON.stringify((new Intl.DateTimeFormat() as any).formatRangeToParts(new Date(0), new Date(86400000))));
} else if (mode === "tolocale-opts") {
  console.log(new Date(0).toLocaleString(undefined, { timeZone: "UTC" }));
} else if (mode === "tolocaledate-opts") {
  console.log(new Date(0).toLocaleDateString(undefined, { timeZone: "UTC", year: "numeric" }));
} else if (mode === "tolocaletime-opts") {
  console.log(new Date(0).toLocaleTimeString(undefined, { timeZone: "UTC", hour: "2-digit" }));
} else if (mode === "tolocale-noargs") {
  console.log(new Date(0).toLocaleString());
} else if (mode === "explicit-zh") {
  console.log(new Intl.DateTimeFormat("zh-CN").resolvedOptions().timeZone);
} else if (mode === "explicit-de") {
  console.log(new Intl.DateTimeFormat("de-DE").resolvedOptions().timeZone);
} else {
  const args = [...process.execArgv, ...process.argv.slice(1)];
  const isNode = /^node(\.exe)?$/.test(path.basename(process.execPath));

  function cleanEnv(overrides: Record<string, string | undefined>): NodeJS.ProcessEnv {
    const e: NodeJS.ProcessEnv = { ...process.env };
    delete e.LC_ALL;
    delete e.LC_MESSAGES;
    delete e.LANG;
    delete e.TZ;
    for (const [k, v] of Object.entries(overrides)) {
      if (v === undefined) delete e[k];
      else e[k] = v;
    }
    return e;
  }

  function runChild(childMode: string, overrides: Record<string, string | undefined>) {
    return spawnSync(process.execPath, args, {
      env: cleanEnv({ ...overrides, V2_DTFTZ_MODE: childMode }),
      encoding: "utf8",
      timeout: 15000,
    });
  }

  // 1. resolvedOptions().timeZone parity with Node 24.22.2 under non-en host locales
  const tzCases: [string, Record<string, string | undefined>][] = [
    ["zh_CN+Shanghai", { LANG: "zh_CN.UTF-8", TZ: "Asia/Shanghai" }],
    ["zh_CN+UTC", { LANG: "zh_CN.UTF-8", TZ: "UTC" }],
    ["zh_CN+unsetTZ", { LANG: "zh_CN.UTF-8" }],
    ["LC_ALL_de+Berlin", { LC_ALL: "de_DE.UTF-8", LANG: "en_US.UTF-8", TZ: "Europe/Berlin" }],
    ["LC_MESSAGES_ja+Tokyo", { LC_MESSAGES: "ja_JP.UTF-8", LANG: "en_US.UTF-8", TZ: "Asia/Tokyo" }],
  ];
  for (const [label, env] of tzCases) {
    const r = runChild("tz-check", env);
    console.log(label, r.status, r.stdout.trim(), r.stderr.trim());
  }

  // 2. Supported default locales (LANG=C, LANG=en_US.UTF-8, LC_ALL=C overriding LANG=zh_CN.UTF-8): formatting succeeds
  const okCases: [string, Record<string, string | undefined>][] = [
    ["LANG=C+UTC", { LANG: "C", TZ: "UTC" }],
    ["LANG=en_US+Shanghai", { LANG: "en_US.UTF-8", TZ: "Asia/Shanghai" }],
    ["LC_ALL=C_overrides_zh", { LANG: "zh_CN.UTF-8", LC_ALL: "C", TZ: "UTC" }],
  ];
  for (const [label, env] of okCases) {
    const r = runChild("en-format-ok", env);
    console.log(label, r.status, r.stdout.trim(), r.stderr.trim());
  }

  // 3. Lazy refusal on formatting under non-en default locale, and eager refusal on explicit unsupported locales
  const UNSUP_DEFAULT = "date formatting in a default language other than en-US (LC_ALL / LC_MESSAGES / LANG)";
  const refusalCases: [string, Record<string, string | undefined>, string, string][] = [
    ["fmt-call", { LANG: "zh_CN.UTF-8", TZ: "Asia/Shanghai" }, UNSUP_DEFAULT, ""],
    ["fmt-bound", { LANG: "zh_CN.UTF-8", TZ: "Asia/Shanghai" }, UNSUP_DEFAULT, "before-bound Asia/Shanghai"],
    ["fmt-parts", { LANG: "zh_CN.UTF-8", TZ: "Asia/Shanghai" }, UNSUP_DEFAULT, ""],
    ["fmt-range", { LANG: "zh_CN.UTF-8", TZ: "Asia/Shanghai" }, UNSUP_DEFAULT, ""],
    ["fmt-range-parts", { LANG: "zh_CN.UTF-8", TZ: "Asia/Shanghai" }, UNSUP_DEFAULT, ""],
    ["tolocale-opts", { LANG: "zh_CN.UTF-8", TZ: "Asia/Shanghai" }, UNSUP_DEFAULT, ""],
    ["tolocaledate-opts", { LANG: "zh_CN.UTF-8", TZ: "Asia/Shanghai" }, UNSUP_DEFAULT, ""],
    ["tolocaletime-opts", { LANG: "zh_CN.UTF-8", TZ: "Asia/Shanghai" }, UNSUP_DEFAULT, ""],
    ["tolocale-noargs", { LANG: "zh_CN.UTF-8", TZ: "Asia/Shanghai" }, "Date.prototype.toLocaleString in a default language other than en-US", ""],
    ["explicit-zh", { LANG: "C", TZ: "UTC" }, 'date formatting for the locale "zh-CN"', ""],
    ["explicit-de", { LANG: "zh_CN.UTF-8", TZ: "Asia/Shanghai" }, 'date formatting for the locale "de-DE"', ""],
  ];
  for (const [m, env, expectedErr, expectedOutPrefix] of refusalCases) {
    const r = runChild(m, env);
    if (isNode) {
      const ok = r.status === 0 && (expectedOutPrefix === "" || r.stdout.startsWith(expectedOutPrefix + "\n"));
      console.log("refusal", m, ok ? "ok" : `NODE_UNEXPECTED status=${r.status} out=${JSON.stringify(r.stdout)} err=${JSON.stringify(r.stderr)}`);
    } else {
      const outTrim = r.stdout.trim();
      const ok =
        r.status !== 0 &&
        r.stderr.includes(`v2: ${expectedErr}`) &&
        r.stderr.includes("not supported yet") &&
        r.stderr.includes("ERR_TSN_UNSUPPORTED") &&
        outTrim === expectedOutPrefix;
      console.log("refusal", m, ok ? "ok" : `TSN_UNEXPECTED status=${r.status} out=${JSON.stringify(outTrim)} err=${JSON.stringify(r.stderr)}`);
    }
  }
}
