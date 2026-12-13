// Tests merging config with the spread operator: defaults are overridden, and {...a, x: 1} only changes the specified field.
interface ClientOptions {
  timeout: number;
  retries: number;
  baseUrl: string;
  verbose: boolean;
}

interface OptionOverrides {
  timeout?: number;
  retries?: number;
  baseUrl?: string;
  verbose?: boolean;
}

const defaults: ClientOptions = {
  timeout: 1000,
  retries: 2,
  baseUrl: "https://api.example.com",
  verbose: false,
};

function merge(base: ClientOptions, over: OptionOverrides): ClientOptions {
  return { ...base, ...over };
}

const fast = merge(defaults, { timeout: 250 });
const chatty = merge(defaults, { verbose: true, retries: 4 });
const moved = merge(chatty, { baseUrl: "https://api.example.org" });
const pinned = { ...moved, timeout: 1 };

function describe(name: string, o: ClientOptions): string {
  return name + " " + o.baseUrl + " timeout " + o.timeout + " retries " + o.retries + " verbose " + o.verbose;
}

const all: ClientOptions[] = [defaults, fast, chatty, moved, pinned];
for (const o of all) {
  console.log(describe("cfg", o));
}
console.log("defaultsKept " + (defaults.timeout === 1000 && defaults.verbose === false));
console.log("fastChanged " + (fast.timeout === 250) + " movedUrl " + (moved.baseUrl === "https://api.example.org"));
console.log("pinned " + pinned.timeout + " " + pinned.retries + " " + pinned.verbose);
