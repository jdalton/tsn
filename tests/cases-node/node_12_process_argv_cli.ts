// Test process.argv: parse command-line arguments (in the test there are no extra arguments, so the default-value path is taken).
interface Options {
  verbose: boolean;
  out: string;
  files: string[];
}

function parse(args: string[]): Options {
  const opts: Options = { verbose: false, out: "a.out", files: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "-v" || a === "--verbose") opts.verbose = true;
    else if (a === "-o" && i + 1 < args.length) {
      i++;
      opts.out = args[i];
    } else opts.files.push(a);
  }
  return opts;
}

console.log(process.argv.length);
const rest = process.argv.slice(2);
console.log(rest.length, rest.join(" ") === "");
const real = parse(rest);
console.log(real.verbose, real.out, real.files.length);
const fake = parse(["-v", "main.ts", "-o", "build/app", "util.ts"]);
console.log(fake.verbose, fake.out, fake.files.join(","));
console.log(process.argv[0].length > 0, process.argv[1].length > 0, process.argv[0].startsWith("/"));
console.log(process.execPath === process.argv[0], process.argv0.length > 0);
let n = 0;
for (const a of process.argv) if (a.length > 0) n++;
console.log(n);
