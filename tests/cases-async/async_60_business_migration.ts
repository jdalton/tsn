// Tests data migration: an async generator reads in batches, transforms concurrently within a batch (increasing delays), retries failures twice, and logic triggers cancellation of the remaining batches.
interface MigrationRow {
  id: string;
  raw: number;
  fails: number;
}

interface MigrationBatch {
  index: number;
  rows: MigrationRow[];
}

interface MigratedRow {
  id: string;
  value: number;
}

const migrationBatches: MigrationBatch[] = [
  {
    index: 1,
    rows: [
      { id: "A1", raw: 10, fails: 0 },
      { id: "A2", raw: 20, fails: 0 },
    ],
  },
  {
    index: 2,
    rows: [
      { id: "B1", raw: 30, fails: 2 },
      { id: "B2", raw: 40, fails: 0 },
    ],
  },
  {
    index: 3,
    rows: [
      { id: "C1", raw: 50, fails: 0 },
      { id: "C2", raw: 60, fails: 0 },
    ],
  },
];

const migrationTrace: string[] = [];

function migrationMark(tag: string): void {
  migrationTrace.push(tag);
  console.log("step", migrationTrace.length, tag);
}

function migrationDelay(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function* readMigrationBatches(signal: AbortSignal): AsyncGenerator<MigrationBatch> {
  for (const batch of migrationBatches) {
    if (signal.aborted) {
      migrationMark("reader-stop");
      return;
    }
    await migrationDelay(1);
    migrationMark("read:" + batch.index);
    yield batch;
  }
  migrationMark("reader-end");
}

async function convertMigrationRow(row: MigrationRow, slot: number, signal: AbortSignal): Promise<MigratedRow> {
  let attempt = 0;
  while (attempt < 3) {
    attempt++;
    if (signal.aborted) {
      throw new Error("cancelled:" + row.id);
    }
    migrationMark("try:" + row.id + ":" + attempt);
    if (attempt <= row.fails) {
      migrationMark("retry:" + row.id + ":" + attempt);
      continue;
    }
    await migrationDelay(slot);
    return { id: row.id, value: row.raw * 3 + slot };
  }
  throw new Error("convertMigrationRow-failed:" + row.id);
}

async function migrationMain(): Promise<void> {
  const controller = new AbortController();
  const signal = controller.signal;
  const ids: string[] = [];
  let doneBatches = 0;
  let migrated = 0;
  for await (const batch of readMigrationBatches(signal)) {
    migrationMark("batch-open:" + batch.index);
    const results = await Promise.all(batch.rows.map((row, slot) => convertMigrationRow(row, slot, signal)));
    const parts: string[] = [];
    for (const item of results) {
      migrated++;
      ids.push(item.id);
      parts.push(item.id + "=" + item.value);
      migrationMark("converted:" + item.id);
    }
    doneBatches++;
    migrationMark("batch-close:" + batch.index + ":" + parts.join("+"));
    if (doneBatches === 2) {
      controller.abort();
      migrationMark("abort:remaining-batches");
    }
  }
  migrationMark("migrate-end");
  console.log("ids " + ids.join(","));
  console.log("batches " + doneBatches + " migrated " + migrated + " aborted " + signal.aborted);
  console.log("trace " + migrationTrace.join(">"));
}

migrationMain();
