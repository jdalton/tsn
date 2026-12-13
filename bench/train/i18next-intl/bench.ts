// i18next with locale data: the i18next workload plus Russian plurals (Intl.PluralRules few / many) and `{{n, number}}`
// (Intl.NumberFormat per language). Was: initialise synchronously with in-memory resources (three languages, two namespaces) and translate generated
// keys: interpolation, plurals, context, nesting, fallbacks, arrays / objects, missing keys, language changes and fixed-T.
import i18next from "i18next";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
const resources: any = {
  en: { translation: { hello: "Hello {{name}}!", item_one: "{{count}} item", item_other: "{{count}} items", friend: "A friend", friend_male: "A boyfriend", friend_female: "A girlfriend", friend_male_one: "{{count}} boyfriend", friend_male_other: "{{count}} boyfriends",
    nested: { deep: { key: "Deep {{a.b}} and $t(hello, {\"name\": \"nest\"})" } }, list: ["one", "two", "three"], obj: { x: "X {{v}}", y: "Y" }, raw: "<b>{{- html}}</b> {{html}}", only_en: "Only English {{n, number}}", fmt: "{{val, uppercase}} / {{n}}" },
    shop: { cart: "Cart of {{user}}: $t(translation:item, {\"count\": {{count}} })", price: "Price: {{p}}" } },
  de: { translation: { hello: "Hallo {{name}}!", item_one: "{{count}} Artikel", item_other: "{{count}} Artikel (viele)", friend: "Ein Freund", friend_female: "Eine Freundin", nested: { deep: { key: "Tief {{a.b}}" } }, list: ["eins", "zwei"], obj: { x: "X-de {{v}}", y: "Y-de" } }, shop: { cart: "Warenkorb von {{user}}" } },
  ru: { translation: { hello: "Привет, {{name}}!", item_one: "{{count}} предмет", item_few: "{{count}} предмета", item_many: "{{count}} предметов", item_other: "{{count}} предмета(ов)", friend: "Друг" }, shop: {} },
};
let missing = 0;
i18next.init({ lng: "en", fallbackLng: ["en"], ns: ["translation", "shop"], defaultNS: "translation", resources, initAsync: false, initImmediate: false, returnObjects: false, saveMissing: true, missingKeyHandler: () => { missing++; }, interpolation: { escapeValue: true } } as any);
i18next.services.formatter!.add("uppercase", (v: any) => String(v).toUpperCase());
const langs = ["en", "de", "ru"], ctx = ["male", "female", "other", undefined];
let h = 82, bytes = 0;
const fixed = langs.map(l => i18next.getFixedT(l, "shop"));
for (let i = 0; i < 25000; i++) {
  const lng = langs[i % 3], n = rnd(120), name = word();
  let s: string;
  switch (i % 11) {
    case 0: s = i18next.t("hello", { name, lng }); break;
    case 1: s = i18next.t("item", { count: n, lng }); break;
    case 2: s = i18next.t("friend", { context: ctx[rnd(4)], count: 1 + rnd(3), lng }); break;
    case 3: s = i18next.t("nested.deep.key", { a: { b: name }, lng }); break;
    case 4: s = (i18next.t("list", { returnObjects: true, lng }) as any).join("+") + JSON.stringify(i18next.t("obj", { returnObjects: true, v: n, lng })); break;
    case 5: s = i18next.t("raw", { html: "<i>" + name + "</i> & co", lng }); break;
    case 6: s = fixed[i % 3]("cart", { user: name, count: n }); break;
    case 7: s = i18next.t(["missing." + name, "only_en"], { n: n * 1234.5, lng }) + i18next.t("nope." + name, { defaultValue: "dflt {{name}}", name, lng }); break;
    case 8: s = i18next.t("shop:price", { p: n / 7, lng }) + i18next.t("fmt", { val: name, n, lng: "en" }); break;
    case 9: s = String(i18next.exists("friend_" + ctx[rnd(3)], { lng })) + i18next.t("really.missing." + (i % 50), { lng }); break;
    default: i18next.changeLanguage(lng); s = i18next.language + i18next.t("hello", { name }) + i18next.dir(lng) + i18next.languages.join(","); i18next.changeLanguage("en");
  }
  bytes += s.length; if (i % 3 == 0) h = hash(h, s);
}
i18next.addResourceBundle("de", "translation", { only_en: "Jetzt auch deutsch" }, true, true);
console.log("bytes", bytes, "missing", missing, "hash", h, i18next.t("only_en", { lng: "de" }), i18next.hasResourceBundle("ru", "shop"));
