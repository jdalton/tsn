// Audit formatting module: receives the types on the interface chain only via import type, and exports stateless plain-text functions.
import type { Entity, Versioned } from "./base.ts";
import type { AuditedEntity, FieldChange, Revision } from "./audit.ts";

export function stamp(item: Entity): string {
  return item.id + "@" + item.createdAt;
}

export function versionTag(item: Versioned): string {
  return "v" + item.version;
}

export function describeChange(change: FieldChange): string {
  return change.field + ": " + change.before + " -> " + change.after;
}

export function revisionDigest(revision: Revision): string {
  return stamp(revision) + " " + versionTag(revision) + " by " + revision.actor;
}

export function approvalLine(entity: AuditedEntity): string {
  return revisionDigest(entity) + " approved=" + entity.approvedBy;
}

export function countChangedFields(revision: Revision): number {
  let fields = 0;
  for (const change of revision.changes) {
    if (change.before !== change.after) fields += 1;
  }
  return fields;
}
