// yaml's Directives: Object.assign({}, Directives.defaultYaml, yaml) with an optional parameter as the last source, the field
// also reassigned with literals written in another key order, and written through later. Key order follows the sources (Node).
class Directives {
  static defaultYaml: Directives["yaml"] = { explicit: false, version: "1.2" };
  static defaultTags: Directives["tags"] = { "!!": "tag:yaml.org,2002:" };
  yaml: { version: "1.1" | "1.2" | "next"; explicit?: boolean };
  tags: Record<string, string>;
  private atNext?: boolean;
  constructor(yaml?: Directives["yaml"], tags?: Directives["tags"]) {
    this.yaml = Object.assign({}, Directives.defaultYaml, yaml);
    this.tags = Object.assign({}, Directives.defaultTags, tags);
  }
  clone(): Directives {
    return new Directives(this.yaml, this.tags);
  }
  atDocument(): Directives {
    const res = new Directives(this.yaml, this.tags);
    switch (this.yaml.version) {
      case "1.1":
        this.atNext = true;
        break;
      case "1.2":
        this.atNext = false;
        this.yaml = { explicit: Directives.defaultYaml.explicit, version: "1.2" };
        break;
    }
    return res;
  }
}
class Doc {
  directives: Directives;
  constructor(version: "1.1" | "1.2" | "next", from?: Directives) {
    if (from) {
      this.directives = from.atDocument();
      if (this.directives.yaml.explicit) version = this.directives.yaml.version;
    } else this.directives = new Directives({ version });
  }
  setVersion(v: "1.1" | "1.2" | "next") {
    this.directives.yaml.version = v;
  }
}
const a = new Directives();
console.log(JSON.stringify(a.yaml), JSON.stringify(a.tags));
const b = new Directives({ version: "1.1" }, { "!e!": "tag:example.com:" });
console.log(JSON.stringify(b.yaml), JSON.stringify(b.tags), b.yaml.explicit);
const c = b.clone();
c.yaml.version = "next";
console.log(JSON.stringify(c.yaml), JSON.stringify(b.yaml), Object.keys(c.tags).join(","));
const d = new Doc("1.2");
d.setVersion("1.1");
const e = new Doc("next", d.directives);
e.setVersion("1.2");
console.log(JSON.stringify(d.directives.yaml), JSON.stringify(e.directives.yaml), JSON.stringify(e.directives.atDocument().yaml));
