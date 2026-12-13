// Audit record interface module: further extends change details and audit entries on top of Versioned, forming a multi-layer interface chain.
import type { Entity, Versioned } from "./base.ts";

export interface FieldChange extends Entity {
  readonly field: string;
  readonly before: string;
  readonly after: string;
}

export interface Revision extends Versioned {
  readonly actor: string;
  readonly changes: FieldChange[];
}

export interface AuditedEntity extends Revision {
  readonly approvedBy: string;
}
