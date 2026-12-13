// Base entity interface module: defines read-only identifier and version fields, as the starting point of the interface extension chain.
export interface Entity {
  readonly id: string;
  readonly createdAt: string;
}

export interface Versioned extends Entity {
  readonly version: number;
}

export interface NamedEntity extends Entity {
  readonly name: string;
}

export function entityId(item: Entity): string {
  return item.id;
}

export function sameEntity(left: Entity, right: Entity): boolean {
  return left.id === right.id;
}
