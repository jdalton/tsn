// expect-error: error[TSN2002]: class anon extends a class expression that captures outer variables, not supported yet
// Capturing outer variables in a class expression is itself already supported (see cases/cls_26…cls_29); what is not supported yet is "using a class expression that captures outer variables
// as a superclass": the superclass's class record is created fresh on each evaluation, so the subclass's record cannot hardcode it at compile time.
function make(tag: string) {
  const A = class {
    show() {
      return tag
    }
  }
  const B = class extends A {
    more() {
      return 'b' + tag
    }
  }
  return new B().more()
}
console.log(make('x'))
