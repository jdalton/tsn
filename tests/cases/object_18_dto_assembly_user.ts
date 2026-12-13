// Tests DTO assembly: destructure and rename raw rows, fill in a default email, and produce a user view.
interface UserRow {
  id: number;
  full_name: string;
  email?: string;
  created_at: string;
  score: number;
}

interface UserDto {
  id: number;
  displayName: string;
  email: string;
  createdAt: string;
  rank: string;
  passed: boolean;
}

function toDto(row: UserRow): UserDto {
  const { id, full_name: displayName, email, created_at: createdAt, score } = row;
  const mail = email !== undefined ? email : "unknown@example.com";
  let rank = "C";
  if (score >= 90) rank = "A";
  else if (score >= 70) rank = "B";
  const passed = score >= 60;
  return { id, displayName, email: mail, createdAt, rank, passed };
}

const rows: UserRow[] = [
  { id: 1, full_name: "Ann Lee", email: "ann@example.com", created_at: "2024-01-02", score: 95 },
  { id: 2, full_name: "Ben Ito", created_at: "2024-01-05", score: 72 },
  { id: 3, full_name: "Cara Ng", email: "cara@example.com", created_at: "2024-02-11", score: 58 },
  { id: 4, full_name: "Dan Wu", created_at: "2024-03-01", score: 88 },
];

let aCount = 0;
let passedCount = 0;
let filled = 0;
for (const row of rows) {
  const dto = toDto(row);
  if (dto.rank === "A") aCount++;
  if (dto.passed) passedCount++;
  if (dto.email === "unknown@example.com") filled++;
  console.log("dto " + dto.id + " " + dto.displayName + " " + dto.email + " " + dto.createdAt + " " + dto.rank + " " + dto.passed);
}
console.log("rows " + rows.length + " a " + aCount + " passed " + passedCount + " defaulted " + filled);
console.log("allNamed " + (rows[0].full_name.length > 0) + " lastRank " + toDto(rows[3]).rank);
