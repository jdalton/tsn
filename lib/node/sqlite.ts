// node:sqlite (v2 built-in module): DatabaseSync and StatementSync over SQLite (rt/tsn2_sqlite.h). Not yet: user
// functions and aggregates, sessions and changesets, loading an extension (the allowExtension option and
// enableLoadExtension only keep track of whether loading would be allowed), authorizers, backup, serialize, tag stores,
// limits (each says not supported when used).
import { codedError, codedTypeError } from "./internal/errors.ts";
import { pathFromFileURL } from "./internal/file_url.ts";

declare function __tsn2_unsupported(what: string): never;
declare function __tsn2_sqlite_open(path: string, flags: number, foreignKeys: boolean, doubleQuoted: boolean, timeout: number): number;
declare function __tsn2_sqlite_close(db: number): void;
declare function __tsn2_sqlite_exec(db: number, sql: string): void;
declare function __tsn2_sqlite_prepare(db: number, sql: string): number;
declare function __tsn2_sqlite_finalize(st: number): void;
declare function __tsn2_sqlite_params(st: number): any[];
declare function __tsn2_sqlite_reset(st: number, bindings: boolean): void;
declare function __tsn2_sqlite_bind(st: number, i: number, v: unknown): number;
declare function __tsn2_sqlite_step(st: number): boolean;
declare function __tsn2_sqlite_row(st: number, bigInts: boolean, arrays: boolean, u8: unknown): any;
declare function __tsn2_sqlite_all_fast(st: number, bigInts: boolean, arrays: boolean, u8: unknown): any[];
declare function __tsn2_sqlite_get_fast(st: number, bigInts: boolean, arrays: boolean, u8: unknown): any;
declare function __tsn2_sqlite_changes(db: number, bigInts: boolean): any[];
declare function __tsn2_sqlite_columns(st: number): any[];
declare function __tsn2_sqlite_sql(st: number, expanded: boolean): string;
declare function __tsn2_sqlite_in_tx(db: number): boolean;
declare function __tsn2_sqlite_file(db: number, name: string): string | null;

interface DbState {
  h: number;   // 0: closed
  path: string;
  readOnly: boolean;
  foreignKeys: boolean;
  doubleQuoted: boolean;
  allowExtension: boolean;   // the constructor's: whether enableLoadExtension(true) may be called
  loadExtensions: boolean;   // the current state: whether loadExtension may load
  timeout: number;
  bigInts: boolean;
  arrays: boolean;
  bare: boolean;
  unknownNames: boolean;
  statements: Set<StmtState>;
}
interface StmtState {
  h: number;   // 0: finalized
  db: DbState;
  bigInts: boolean;
  arrays: boolean;
  bare: boolean;
  unknownNames: boolean;
  allAnon: boolean;
  params: any[];
  names: Map<string, number> | undefined;   // bare names -> parameter numbers
  runs: number;   // a new run ends the iterators of the one before
}
let cachedObj0: unknown = null;
let cachedSt0: StmtState | null = null;
let cachedObj1: unknown = null;
let cachedSt1: StmtState | null = null;
const dbs = new WeakMap<object, DbState>();
// (the database object stays alive as long as a statement of it does)
const stmts = new WeakMap<object, { st: StmtState; owner: object }>();
// what the program dropped without closing it
const droppedDbs = new FinalizationRegistry<DbState>((s) => {
  if (s.h !== 0) closeDb(s);
});
const droppedStmts = new FinalizationRegistry<StmtState>((s) => {
  if (s.h === 0) return;
  __tsn2_sqlite_finalize(s.h);
  s.h = 0;
  s.db.statements.delete(s);
});
function closeDb(s: DbState): void {
  cachedObj0 = cachedObj1 = null;
  cachedSt0 = cachedSt1 = null;
  for (const st of s.statements) st.h = 0;
  s.statements.clear();
  const h = s.h;
  s.h = 0;
  __tsn2_sqlite_close(h);
}

function invalidState(message: string): Error {
  return codedError("ERR_INVALID_STATE", message);
}
function argType(message: string): TypeError {
  return codedTypeError("ERR_INVALID_ARG_TYPE", message);
}
function dbState(o: unknown): DbState {
  const s = typeof o === "object" && o !== null ? dbs.get(o) : undefined;
  if (s === undefined) throw new TypeError("Illegal invocation");
  return s;
}
function openState(o: unknown): DbState {
  const s = dbState(o);
  if (s.h === 0) throw invalidState("database is not open");
  return s;
}
function stmtState(o: unknown): StmtState {
  if (o === cachedObj0 && cachedSt0 !== null) {
    if (cachedSt0.h === 0) throw invalidState("statement has been finalized");
    return cachedSt0;
  }
  if (o === cachedObj1 && cachedSt1 !== null) {
    if (cachedSt1.h === 0) throw invalidState("statement has been finalized");
    return cachedSt1;
  }
  const s = typeof o === "object" && o !== null ? stmts.get(o) : undefined;
  if (s === undefined) throw new TypeError("Illegal invocation");
  if (s.st.h === 0) throw invalidState("statement has been finalized");
  cachedObj1 = cachedObj0;
  cachedSt1 = cachedSt0;
  cachedObj0 = o;
  cachedSt0 = s.st;
  return s.st;
}
function pathOf(path: any): string {
  let p: unknown = path;
  if (path instanceof Uint8Array) p = Buffer.from(path.buffer, path.byteOffset, path.byteLength).toString();
  else if (typeof path === "object" && path !== null && typeof path.href === "string" && typeof path.protocol === "string") {
    if (path.protocol !== "file:") throw codedTypeError("ERR_INVALID_URL_SCHEME", "The URL must be of scheme file:");
    // SQLite reads the query of a file: URI itself (SQLITE_OPEN_URI)
    p = path.search ? path.href : pathFromFileURL(path);
  }
  if (typeof p !== "string" || p.includes("\0")) throw argType('The "path" argument must be a string, Uint8Array, or URL without null bytes.');
  return p;
}
function booleanOption(options: any, name: string, dflt: boolean): boolean {
  const v = options[name];
  if (v === undefined) return dflt;
  if (typeof v !== "boolean") throw argType(`The "options.${name}" argument must be a boolean.`);
  return v;
}

const READONLY = 1, READWRITE = 2, CREATE = 4, URI = 64;
function openDb(s: DbState): void {
  s.h = __tsn2_sqlite_open(s.path, (s.readOnly ? READONLY : READWRITE | CREATE) | URI, s.foreignKeys, s.doubleQuoted, s.timeout);
}
function getter(o: object, name: string, get: () => unknown): void {
  Object.defineProperty(o, name, { get: get, enumerable: true, configurable: true });
}

export class DatabaseSync {
  constructor(...args: any[]) {
    const path = pathOf(args[0]);
    const options: any = args[1] === undefined ? {} : args[1];
    if (typeof options !== "object" || options === null) throw argType('The "options" argument must be an object.');
    const open = booleanOption(options, "open", true);
    const allowExtension = booleanOption(options, "allowExtension", false);
    const s: DbState = {
      h: 0, path: path, readOnly: booleanOption(options, "readOnly", false),
      foreignKeys: booleanOption(options, "enableForeignKeyConstraints", true),
      doubleQuoted: booleanOption(options, "enableDoubleQuotedStringLiterals", false),
      allowExtension: allowExtension, loadExtensions: allowExtension,
      timeout: 0, bigInts: false, arrays: false, bare: true, unknownNames: false, statements: new Set<StmtState>(),
    };
    if (options.timeout !== undefined) {
      if (typeof options.timeout !== "number" || (options.timeout | 0) !== options.timeout) throw argType('The "options.timeout" argument must be an integer.');
      s.timeout = options.timeout;
    }
    s.bigInts = booleanOption(options, "readBigInts", false);
    s.arrays = booleanOption(options, "returnArrays", false);
    s.bare = booleanOption(options, "allowBareNamedParameters", true);
    s.unknownNames = booleanOption(options, "allowUnknownNamedParameters", false);
    if (booleanOption(options, "defensive", false)) __tsn2_unsupported("sqlite.DatabaseSync with the option defensive");
    if (options.limits !== undefined) __tsn2_unsupported("sqlite.DatabaseSync with the option limits");
    dbs.set(this, s);
    getter(this, "isOpen", () => s.h !== 0);
    getter(this, "isTransaction", () => {
      if (s.h === 0) throw invalidState("database is not open");
      return __tsn2_sqlite_in_tx(s.h);
    });
    getter(this, "limits", () => __tsn2_unsupported("sqlite.DatabaseSync.limits"));
    Object.defineProperty(this, Symbol.for("sqlite-type"), { value: "node:sqlite", writable: false, enumerable: true, configurable: true });
    droppedDbs.register(this, s);
    if (open) openDb(s);
  }
  open(): void {
    const s = dbState(this);
    if (s.h !== 0) throw invalidState("database is already open");
    openDb(s);
  }
  close(): void {
    closeDb(openState(this));
  }
  prepare(...args: any[]): StatementSync {
    const s = openState(this);
    const sql = args[0];
    if (typeof sql !== "string") throw argType('The "sql" argument must be a string.');
    const o: any = args[1] === undefined ? {} : args[1];
    if (typeof o !== "object" || o === null) throw argType('The "options" argument must be an object.');
    const h = __tsn2_sqlite_prepare(s.h, sql);
    if (h === 0) throw codedTypeError("ERR_INVALID_ARG_VALUE", "The SQL query contains no statements.");
    const params = __tsn2_sqlite_params(h);
    let allAnon = true;
    for (let i = 0; i < params.length; i++) {
      if (params[i] !== null && params[i][0] !== "?") { allAnon = false; break; }
    }
    const st: StmtState = {
      h: h, db: s, bigInts: booleanOption(o, "readBigInts", s.bigInts), arrays: booleanOption(o, "returnArrays", s.arrays),
      bare: booleanOption(o, "allowBareNamedParameters", s.bare), unknownNames: booleanOption(o, "allowUnknownNamedParameters", s.unknownNames),
      allAnon: allAnon, params: params, names: undefined, runs: 0,
    };
    const r: any = Object.create(StatementSync.prototype);
    s.statements.add(st);
    stmts.set(r, { st: st, owner: this });
    droppedStmts.register(r, st);
    getter(r, "sourceSQL", () => __tsn2_sqlite_sql(live(st), false));
    getter(r, "expandedSQL", () => __tsn2_sqlite_sql(live(st), true));
    return r;
  }
  exec(...args: any[]): void {
    const s = openState(this);
    if (typeof args[0] !== "string") throw argType('The "sql" argument must be a string.');
    __tsn2_sqlite_exec(s.h, args[0]);
  }
  location(...args: any[]): string | null {
    const s = openState(this);
    if (args[0] !== undefined && typeof args[0] !== "string") throw argType('The "dbName" argument must be a string.');
    return __tsn2_sqlite_file(s.h, args[0] === undefined ? "main" : args[0]) || null;
  }
  function(...args: any[]): void {
    __tsn2_unsupported("sqlite.DatabaseSync.function");
  }
  aggregate(...args: any[]): void {
    __tsn2_unsupported("sqlite.DatabaseSync.aggregate");
  }
  createTagStore(...args: any[]): void {
    __tsn2_unsupported("sqlite.DatabaseSync.createTagStore");
  }
  createSession(...args: any[]): void {
    __tsn2_unsupported("sqlite.DatabaseSync.createSession");
  }
  applyChangeset(...args: any[]): void {
    __tsn2_unsupported("sqlite.DatabaseSync.applyChangeset");
  }
  // (Node: the database must be open, then the argument's type, then the constructor's allowExtension; the state it sets is
  // what loadExtension checks. Extension loading itself is not here, so loadExtension says so when it comes to it)
  enableLoadExtension(...args: any[]): void {
    const s = openState(this);
    const allow = setFlag(args[0], "allow");
    if (allow && !s.allowExtension) throw invalidState("Cannot enable extension loading because it was disabled at database creation.");
    s.loadExtensions = allow;
  }
  enableDefensive(...args: any[]): void {
    __tsn2_unsupported("sqlite.DatabaseSync.enableDefensive");
  }
  loadExtension(...args: any[]): void {
    const s = openState(this);
    if (typeof args[0] !== "string") throw argType('The "path" argument must be a string.');
    if (!s.loadExtensions) throw invalidState("extension loading is not allowed");
    __tsn2_unsupported("sqlite.DatabaseSync.loadExtension");
  }
  serialize(...args: any[]): void {
    __tsn2_unsupported("sqlite.DatabaseSync.serialize");
  }
  deserialize(...args: any[]): void {
    __tsn2_unsupported("sqlite.DatabaseSync.deserialize");
  }
  setAuthorizer(...args: any[]): void {
    __tsn2_unsupported("sqlite.DatabaseSync.setAuthorizer");
  }
  [Symbol.dispose](): void {
    const s = dbState(this);
    if (s.h !== 0) closeDb(s);
  }
}

function live(st: StmtState): number {
  if (st.h === 0) throw invalidState("statement has been finalized");
  return st.h;
}
// the statement ready to run, its parameters bound: ({names}?, ...values)
function bind(st: StmtState, args: any[]): void {
  st.runs++;
  const nArgs = args.length;
  const a0 = nArgs > 0 ? args[0] : undefined;
  const isNamedObj = nArgs > 0 && typeof a0 === "object" && a0 !== null && !ArrayBuffer.isView(a0);
  if (!isNamedObj && st.allAnon) {
    __tsn2_sqlite_reset(st.h, nArgs < st.params.length);
    for (let k = 0; k < nArgs; k++) bindValue(st, k + 1, args[k]);
    return;
  }
  __tsn2_sqlite_reset(st.h, true);
  let first = 0;
  if (isNamedObj) {
    const a = a0;
    first = 1;
    if (st.bare && st.names === undefined) {
      const m = new Map<string, number>();
      for (let i = 0; i < st.params.length; i++) {
        const full = st.params[i];
        if (full === null) continue;
        const bare = full.slice(1);
        const before = m.get(bare);
        if (before !== undefined) throw invalidState(`Cannot create bare named parameter '${bare}' because of conflicting names '${st.params[before - 1]}' and '${full}'.`);
        m.set(bare, i + 1);
      }
      st.names = m;
    }
    for (const k of Object.keys(a)) {
      let i = st.params.indexOf(k) + 1;
      if (i === 0 && st.bare) i = (st.names as Map<string, number>).get(k) ?? 0;
      if (i === 0) {
        if (st.unknownNames) continue;
        throw invalidState(`Unknown named parameter '${k}'`);
      }
      bindValue(st, i, a[k]);
    }
  }
  let i = 1;
  for (let k = first; k < nArgs; k++) {
    // (a numbered one, ?1, counts as one without a name)
    while (i <= st.params.length && st.params[i - 1] !== null && st.params[i - 1][0] !== "?") i++;
    bindValue(st, i, args[k]);
    i++;
  }
}
function bindValue(st: StmtState, i: number, v: unknown): void {
  const r = __tsn2_sqlite_bind(st.h, i, v);
  if (r === 1) throw argType(`Provided value cannot be bound to SQLite parameter ${i}.`);
  if (r === 2) throw codedTypeError("ERR_INVALID_ARG_VALUE", "BigInt value is too large to bind.");
}
function rowOf(st: StmtState): any {
  return __tsn2_sqlite_row(st.h, st.bigInts, st.arrays, Uint8Array);
}
function setFlag(v: unknown, name: string): boolean {
  if (typeof v !== "boolean") throw argType(`The "${name}" argument must be a boolean.`);
  return v;
}

function result(done: boolean, value: unknown): any {
  const r = Object.create(null);
  r.done = done;
  r.value = value;
  return r;
}
interface RowsState { st: StmtState; owner: unknown; run: number; done: boolean }
const rowsStates = new WeakMap<object, RowsState>();
function rowsState(o: unknown): RowsState {
  const s = typeof o === "object" && o !== null ? rowsStates.get(o) : undefined;
  if (s === undefined) throw new TypeError("Illegal invocation");
  live(s.st);
  return s;
}
class StatementSyncIterator {
  next(): any {
    const s = rowsState(this);
    if (s.done) return result(true, null);
    if (s.run !== s.st.runs) throw invalidState("iterator was invalidated");
    let more = false;
    try {
      more = __tsn2_sqlite_step(s.st.h);
    } catch (e) {
      s.done = true;
      __tsn2_sqlite_reset(s.st.h, false);
      throw e;
    }
    if (!more) {
      s.done = true;
      __tsn2_sqlite_reset(s.st.h, false);
      return result(true, null);
    }
    return result(false, rowOf(s.st));
  }
  return(): any {
    const s = rowsState(this);
    if (!s.done && s.run === s.st.runs) __tsn2_sqlite_reset(s.st.h, false);
    s.done = true;
    return result(true, null);
  }
  [Symbol.iterator](): any {
    return this;
  }
}
// (v2 has no %IteratorPrototype% yet: its two members here)
Object.defineProperty(StatementSyncIterator.prototype, Symbol.toStringTag, { value: "Iterator", writable: false, enumerable: false, configurable: true });

export class StatementSync {
  constructor() {
    throw codedError("ERR_ILLEGAL_CONSTRUCTOR", "Illegal constructor");
  }
  iterate(...args: any[]): any {
    const st = stmtState(this);
    bind(st, args);
    const r = new StatementSyncIterator();
    rowsStates.set(r, { st: st, owner: this, run: st.runs, done: false });
    return r;
  }
  all(...args: any[]): any[] {
    const st = stmtState(this);
    const n = args.length;
    if (st.allAnon && (n === 0 || typeof args[0] !== "object" || args[0] === null)) {
      st.runs++;
      __tsn2_sqlite_reset(st.h, n < st.params.length);
      for (let k = 0; k < n; k++) bindValue(st, k + 1, args[k]);
    } else {
      bind(st, args.slice());
    }
    return __tsn2_sqlite_all_fast(st.h, st.bigInts, st.arrays, Uint8Array);
  }
  get(...args: any[]): any {
    const st = stmtState(this);
    const n = args.length;
    if (st.allAnon && (n === 0 || typeof args[0] !== "object" || args[0] === null)) {
      st.runs++;
      __tsn2_sqlite_reset(st.h, n < st.params.length);
      for (let k = 0; k < n; k++) bindValue(st, k + 1, args[k]);
    } else {
      bind(st, args.slice());
    }
    return __tsn2_sqlite_get_fast(st.h, st.bigInts, st.arrays, Uint8Array);
  }
  run(...args: any[]): any {
    const st = stmtState(this);
    bind(st, args);
    try {
      __tsn2_sqlite_step(st.h);
    } finally {
      __tsn2_sqlite_reset(st.h, false);
    }
    const c = __tsn2_sqlite_changes(st.db.h, st.bigInts);
    return { changes: c[0], lastInsertRowid: c[1] };
  }
  columns(): any[] {
    const c = __tsn2_sqlite_columns(stmtState(this).h);
    const out: any[] = [];
    for (let i = 0; i < c.length; i += 5) {
      const r = Object.create(null);
      r.column = c[i];
      r.database = c[i + 1];
      r.name = c[i + 2];
      r.table = c[i + 3];
      r.type = c[i + 4];
      out.push(r);
    }
    return out;
  }
  setAllowBareNamedParameters(...args: any[]): void {
    const st = stmtState(this);
    st.bare = setFlag(args[0], "allowBareNamedParameters");
  }
  setAllowUnknownNamedParameters(...args: any[]): void {
    const st = stmtState(this);
    st.unknownNames = setFlag(args[0], "enabled");
  }
  setReadBigInts(...args: any[]): void {
    const st = stmtState(this);
    st.bigInts = setFlag(args[0], "readBigInts");
  }
  setReturnArrays(...args: any[]): void {
    const st = stmtState(this);
    st.arrays = setFlag(args[0], "returnArrays");
  }
  close(): void {
    const st = stmtState(this);
    cachedObj0 = cachedObj1 = null;
    cachedSt0 = cachedSt1 = null;
    __tsn2_sqlite_finalize(st.h);
    st.h = 0;
    st.db.statements.delete(st);
  }
}
// (native functions in Node: no declared parameters)
export class Session {
  constructor() {
    throw codedError("ERR_ILLEGAL_CONSTRUCTOR", "Illegal constructor");
  }
}
export function backup(...args: unknown[]): never {
  __tsn2_unsupported("sqlite.backup");
}
export const constants: Record<string, number> = Object.freeze(
{
  SQLITE_CHANGESET_OMIT: 0, SQLITE_CHANGESET_REPLACE: 1, SQLITE_CHANGESET_ABORT: 2, SQLITE_CHANGESET_DATA: 1, SQLITE_CHANGESET_NOTFOUND: 2, SQLITE_CHANGESET_CONFLICT: 3,
  SQLITE_CHANGESET_CONSTRAINT: 4, SQLITE_CHANGESET_FOREIGN_KEY: 5, SQLITE_OK: 0, SQLITE_DENY: 1, SQLITE_IGNORE: 2, SQLITE_CREATE_INDEX: 1,
  SQLITE_CREATE_TABLE: 2, SQLITE_CREATE_TEMP_INDEX: 3, SQLITE_CREATE_TEMP_TABLE: 4, SQLITE_CREATE_TEMP_TRIGGER: 5, SQLITE_CREATE_TEMP_VIEW: 6, SQLITE_CREATE_TRIGGER: 7,
  SQLITE_CREATE_VIEW: 8, SQLITE_DELETE: 9, SQLITE_DROP_INDEX: 10, SQLITE_DROP_TABLE: 11, SQLITE_DROP_TEMP_INDEX: 12, SQLITE_DROP_TEMP_TABLE: 13,
  SQLITE_DROP_TEMP_TRIGGER: 14, SQLITE_DROP_TEMP_VIEW: 15, SQLITE_DROP_TRIGGER: 16, SQLITE_DROP_VIEW: 17, SQLITE_INSERT: 18, SQLITE_PRAGMA: 19,
  SQLITE_READ: 20, SQLITE_SELECT: 21, SQLITE_TRANSACTION: 22, SQLITE_UPDATE: 23, SQLITE_ATTACH: 24, SQLITE_DETACH: 25,
  SQLITE_ALTER_TABLE: 26, SQLITE_REINDEX: 27, SQLITE_ANALYZE: 28, SQLITE_CREATE_VTABLE: 29, SQLITE_DROP_VTABLE: 30, SQLITE_FUNCTION: 31,
  SQLITE_SAVEPOINT: 32, SQLITE_COPY: 0, SQLITE_RECURSIVE: 33,
});
export default { DatabaseSync, StatementSync, Session, constants, backup };
