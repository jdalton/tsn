// Globals only the standard library's DOM declarations know (window, document, self) do not exist in Node: typeof gives "undefined"
// and the short-circuited reads after it never run (openai's isRunningInBrowser).
const isRunningInBrowser = () => {
  return typeof window !== "undefined" && typeof window.document !== "undefined" && typeof navigator !== "undefined";
};
console.log(isRunningInBrowser());
console.log(typeof document, typeof self, typeof navigator, typeof fetch);
