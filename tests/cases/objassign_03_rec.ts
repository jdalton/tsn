// Object.assign whose result is a dictionary (Record): copies key by key; nullable sources; when the result is a small by-value object it is converted to another with a different field layout (previously a hard bit-cast)
const defaultTags: Record<string, string> = { '!!': 'tag:yaml.org,2002:', '!': '!' }
class Dir {
  tags: Record<string, string>
  yaml: { version: string; explicit?: boolean }
  static defaultYaml = { version: '1.2', explicit: false }
  constructor(yaml?: { version: string; explicit?: boolean }, tags?: Record<string, string>) {
    this.yaml = Object.assign({}, Dir.defaultYaml, yaml)
    this.tags = Object.assign({}, defaultTags, tags)
  }
}
const a = new Dir()
const b = new Dir({ version: '1.1' }, { '!e!': 'tag:example.com', '!': '?' })
console.log(JSON.stringify(a.tags), a.yaml.version, a.yaml.explicit)
console.log(JSON.stringify(b.tags), b.yaml.version, b.yaml.explicit, a.tags === defaultTags)
