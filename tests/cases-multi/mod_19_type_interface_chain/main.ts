// Tests types flowing only between modules: the interface extension chain spans files, import type passes them along, and the runtime is all pure functions.
import type { Entity, Versioned } from "./base.ts";
import type { AuditedEntity, FieldChange, Revision } from "./audit.ts";
import { entityId, sameEntity } from "./base.ts";
import {
  approvalLine,
  countChangedFields,
  describeChange,
  revisionDigest,
  stamp,
  versionTag,
} from "./format.ts";

const changesA: FieldChange[] = [
  { id: "ch-1", createdAt: "2024-01-02", field: "price", before: "1200", after: "1350" },
  { id: "ch-2", createdAt: "2024-01-02", field: "title", before: "旧标题", after: "新标题" },
  { id: "ch-3", createdAt: "2024-01-02", field: "price", before: "1350", after: "1350" },
];

const changesB: FieldChange[] = [
  { id: "ch-4", createdAt: "2024-02-11", field: "status", before: "draft", after: "active" },
];

const revisionA: Revision = {
  id: "rev-A",
  createdAt: "2024-01-02",
  version: 3,
  actor: "alice",
  changes: changesA,
};

const revisionB: Revision = {
  id: "rev-B",
  createdAt: "2024-02-11",
  version: 1,
  actor: "bob",
  changes: changesB,
};

const audited: AuditedEntity = {
  id: "rev-C",
  createdAt: "2024-03-05",
  version: 7,
  actor: "carol",
  changes: changesB,
  approvedBy: "dave",
};

const revisions: Revision[] = [revisionA, revisionB, audited];
let changedFields = 0;

for (const revision of revisions) {
  console.log("摘要", revisionDigest(revision));
  console.log("  标识", entityId(revision), "版本", versionTag(revision), "时间", stamp(revision));
  console.log("  变更数", revision.changes.length, "有效变更", countChangedFields(revision));
  for (const change of revision.changes) {
    console.log("   ", describeChange(change));
  }
  changedFields += countChangedFields(revision);
}

console.log("版本记录", revisions.length, "有效变更合计", changedFields);
console.log("审批行", approvalLine(audited));

const asEntity: Entity = revisionA;
const asVersioned: Versioned = revisionB;
console.log("按基接口读取", asEntity.id, asVersioned.version, asVersioned.id);
console.log("同一实体判断", sameEntity(asEntity, revisionA), sameEntity(revisionA, revisionB));
console.log("层级", "AuditedEntity -> Revision -> Versioned -> Entity");
