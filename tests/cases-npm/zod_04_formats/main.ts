import { z } from "zod";
// String formats: the runtime checks uuid and the default datetime with hand-written matchers; every verdict must equal zod's regex.
const dt = z.iso.datetime();
const dtOff = z.iso.datetime({ offset: true });
const dtLocal = z.iso.datetime({ local: true });
const dtPrec = z.iso.datetime({ precision: 3 });
const uuid = z.uuid();
const uuid4 = z.uuid({ version: "v4" });
const guid = z.guid();
const dates = [
  "2024-01-02T03:04:05Z", "2024-01-02T03:04:05.1Z", "2024-01-02T03:04:05.123456789Z", "2024-01-02T03:04:05.Z", "2024-01-02T03:04Z",
  "2024-02-29T00:00:00Z", "2023-02-29T00:00:00Z", "1900-02-29T00:00:00Z", "2000-02-29T00:00:00Z", "0000-02-29T00:00:00Z", "2100-02-28T23:59:59Z",
  "2024-04-31T00:00:00Z", "2024-04-30T00:00:00Z", "2024-12-31T23:59:59Z", "2024-13-01T00:00:00Z", "2024-00-10T00:00:00Z", "2024-01-00T00:00:00Z",
  "2024-01-02T24:00:00Z", "2024-01-02T23:60:00Z", "2024-01-02T23:59:60Z", "2024-01-02t03:04:05Z", "2024-01-02T03:04:05z", "2024-01-02 03:04:05Z",
  "2024-01-02T03:04:05+02:00", "2024-01-02T03:04:05", "2024-01-02T03:04", "24-01-02T03:04:05Z", "2024-1-02T03:04:05Z", "+2024-01-02T03:04:05Z",
  "2024-01-02T03:04:05ZZ", "2024-01-02T03:04:05.12aZ", "２０２４-01-02T03:04:05Z", "2024-01-02T03:04:05.000Z", "",
];
for (const s of dates) {
  console.log(JSON.stringify(s), dt.safeParse(s).success, dtOff.safeParse(s).success, dtLocal.safeParse(s).success, dtPrec.safeParse(s).success);
}
const ids = [
  "123e4567-e89b-12d3-a456-426614174000", "123E4567-E89B-12D3-A456-426614174000", "123e4567-e89b-02d3-a456-426614174000",
  "123e4567-e89b-92d3-a456-426614174000", "123e4567-e89b-12d3-c456-426614174000", "123e4567-e89b-42d3-B456-426614174000",
  "00000000-0000-0000-0000-000000000000", "ffffffff-ffff-ffff-ffff-ffffffffffff", "FFFFFFFF-FFFF-FFFF-FFFF-FFFFFFFFFFFF",
  "123e4567e89b12d3a456426614174000", "123e4567-e89b-12d3-a456-42661417400", "123e4567-e89b-12d3-a456-4266141740000",
  "g23e4567-e89b-12d3-a456-426614174000", "123e4567_e89b-12d3-a456-426614174000", "",
];
for (const s of ids) console.log(JSON.stringify(s), uuid.safeParse(s).success, uuid4.safeParse(s).success, guid.safeParse(s).success);
const r = z.object({ at: z.iso.datetime(), id: z.uuid() }).safeParse({ at: "2024-02-30T00:00:00Z", id: "x" });
if (!r.success) console.log(JSON.stringify(r.error.issues));
