// yaml's doc.toJS(opts) / directives.toString(doc): calling a method through an interface, where some implementation has overloads (the name's type is the first overload signature,
// the generated m_ function follows the implementation's parameters), and another implementation's options object is a different merged struct: at dispatch, the arguments must be converted according to each implementation's parameters.
interface Opts { indent?: number; sep?: string }
interface Shower { show(o?: Opts): string }
class A implements Shower {
  name = 'a'
  show(): string
  show(o?: Opts): string
  show(o?: Opts, extra?: string): string {
    return this.name + ':' + (o?.indent ?? 0) + (o?.sep ?? ',') + (extra ?? '')
  }
}
class B implements Shower {
  show(o?: { indent?: number; sep?: string; flag?: boolean }) {
    return 'b:' + (o?.indent ?? -1) + (o?.flag ? '!' : '')
  }
}
const bf = new B()
console.log(bf.show({ flag: true, indent: 3 }))
const xs: Shower[] = [new A(), bf]
for (const x of xs) console.log(x.show(), x.show({ indent: 2 }), x.show({ sep: ';', indent: 1 }))
