// An object literal's own type passed to an `any` parameter that reads it by computed key (minisearch's getOwnProperty(defaultOptions, name)):
// its values are only that literal, so it keeps its fixed shape, and spreading it into a typed literal still works.
type Logger = (level: string, msg: string) => void;
interface Options { fields: string[]; idField?: string; tokenize?: (t: string) => string[]; boost?: { [field: string]: number } }
interface Full { fields: string[]; idField: string; tokenize: (t: string) => string[]; logger: Logger; autoVacuum: boolean; storeFields: string[] }

const defaultOptions = {
  idField: 'id',
  tokenize: (text: string) => text.split(/\s+/),
  fields: undefined,
  storeFields: [],
  logger: (level: string, message: string): void => { console.log(level, message) },
  autoVacuum: true,
};

const getOwnProperty = (object: any, property: string) =>
  Object.prototype.hasOwnProperty.call(object, property) ? object[property] : undefined;

class Index {
  _options: Full;
  constructor(options: Options) {
    this._options = { ...defaultOptions, ...options, autoVacuum: false } as Full;
  }
  static getDefault(name: string): any { return getOwnProperty(defaultOptions, name); }
  boostOf(o: Options, f: string): number { return getOwnProperty(o.boost, f) || 1; }
}

const ix = new Index({ fields: ['title', 'text'], idField: 'key' });
console.log(ix._options.fields.join(','), ix._options.idField, ix._options.autoVacuum, ix._options.tokenize('a b  c').length);
ix._options.logger('info', 'hello');
console.log(Index.getDefault('idField'), Index.getDefault('autoVacuum'), Index.getDefault('nope'));
console.log(ix.boostOf({ fields: [], boost: { title: 3 } }, 'title'), ix.boostOf({ fields: [], boost: {} }, 'text'));
