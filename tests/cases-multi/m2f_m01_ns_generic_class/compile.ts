// The shape of tsn's typebox/compile stub: a generic class with defaults for every type parameter, and a factory.
export interface TSchema {
  type?: string;
}
export type TProperties = Record<string, TSchema>;
export class Validator<Context extends TProperties = TProperties, Type extends TSchema = TSchema> {
  private readonly context: Context;
  private readonly type: Type;
  constructor(context: Context, type: Type) {
    this.context = context;
    this.type = type;
  }
  Check(value: unknown): boolean {
    return this.type.type === undefined || typeof value === this.type.type;
  }
  Type(): Type {
    return this.type;
  }
}
export function Compile<const Type extends TSchema>(type: Type): Validator<{}, Type> {
  return new Validator<{}, Type>({}, type);
}
