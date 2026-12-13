// yaml's Schema.clone: a class in another module (its C name carries a module prefix) is copied with Object.create(Class.prototype, Object.getOwnPropertyDescriptors(this)).
export class Schema {
  name: string
  tags: string[]
  constructor(name: string) {
    this.name = name
    this.tags = ['a', 'b']
  }
  clone(): Schema {
    const copy: Schema = Object.create(Schema.prototype, Object.getOwnPropertyDescriptors(this))
    copy.tags = this.tags.slice()
    return copy
  }
  describe() {
    return `${this.name}:${this.tags.join(',')}`
  }
}
