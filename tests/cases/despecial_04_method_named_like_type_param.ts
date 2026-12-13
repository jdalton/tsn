// A generic class whose methods have the names of its type parameters (typebox 1.3.27's Validator<Context, Type, …> with Context()
// and Type()): the method's symbol also carries the type parameter's declaration, which is not a function.
class Validator<Context, Type> {
  private readonly context: Context;
  private readonly type: Type;
  constructor(context: Context, type: Type) {
    this.context = context;
    this.type = type;
  }
  public Context(): Context {
    return this.context;
  }
  public Type(): Type {
    return this.type;
  }
  public Describe(): string {
    return JSON.stringify([this.Context(), this.Type()]);
  }
}
const v = new Validator({ a: 1 }, "str");
console.log(v.Describe(), v.Type().length, v.Context().a);
