// Test oracle for trusted --check-v2 requests, on the original filesystem.
// Read sources as data. Do not load application modules or run their code.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

// Use the compiler already installed for the Node compatibility tests.
const ts = createRequire(new URL("../node-compat/package.json", import.meta.url))("typescript");

function checkFile(file, index, totals) {
  function fail(reason) {
    throw Error(`static sites: file ${index}, ${reason}`);
  }
  const text = ts.sys.readFile(file.path);
  if (text === undefined) fail("cannot read original source");
  const source = ts.createSourceFile(file.path, text, ts.ScriptTarget.Latest);
  if (source.parseDiagnostics.length) fail(`parse error TS${source.parseDiagnostics[0].code}`);

  // TypeScript positions use UTF-16. tsrs records byte positions including
  // leading trivia. Consume each prefix once, even in a large barrel file.
  let cursor = 0, bytes = 0;
  function offset(position) {
    if (position < cursor || position > text.length) fail("invalid source position");
    bytes += Buffer.byteLength(text.slice(cursor, position));
    cursor = position;
    return bytes;
  }

  const actual = file.sites.filter(site => site.kind === "import" || site.kind === "export");
  let next = 0;
  for (const statement of source.statements) {
    let kind;
    if (ts.isImportDeclaration(statement) && !statement.importClause?.isTypeOnly) kind = "import";
    else if (ts.isExportDeclaration(statement) && !statement.isTypeOnly && statement.moduleSpecifier) kind = "export";
    else continue;

    const literal = statement.moduleSpecifier;
    if (!ts.isStringLiteral(literal)) fail("expected a literal module specifier");
    const start = offset(literal.pos);
    const end = offset(literal.end);
    const site = actual[next++];
    if (!site || site.kind !== kind || site.loader !== "import" || site.text !== literal.text ||
        site.start !== start || site.end !== end) {
      fail(`request ${next}, expected ${kind} at ${start}..${end}`);
    }
    totals[kind]++;
  }
  if (actual.length !== next) fail(`unexpected request ${next + 1}`);
  totals.files++;
}

const requests = process.argv.slice(2);
if (!requests.length) throw Error("usage: node tools/fv/check_static_sites.mjs REQUEST.json ...");
for (const path of requests) {
  const { files } = JSON.parse(readFileSync(path, "utf8"));
  if (!Array.isArray(files) || !files.length) throw Error("missing graph files");
  const totals = { files: 0, import: 0, export: 0 };
  for (const [i, file] of files.entries()) checkFile(file, i, totals);
  console.log(`STATIC_SITES_OK ts=${ts.version} files=${totals.files} imports=${totals.import} exports=${totals.export}`);
}
