// Grade calculation module: computes totals and averages by student, class or subject, and generates a deterministic ranking table.
import type { Student, Subject } from "./student.ts";
import { Subjects } from "./student.ts";

export interface RankingRow {
  student: Student;
  total: number;
  average: number;
  rank: number;
}

export function totalOf(student: Student): number {
  let total = 0;
  for (const subject of Subjects) {
    total += student.scores[subject];
  }
  return total;
}
export function studentAverage(student: Student): number {
  return Math.floor(totalOf(student) / Subjects.length);
}

export function classStudents(students: Student[], className: string): Student[] {
  return students.filter((student: Student): boolean => student.className === className);
}

export function classAverage(students: Student[], className: string): number {
  const members = classStudents(students, className);
  if (members.length === 0) return 0;
  let total = 0;
  for (const student of members) total += totalOf(student);
  return Math.floor(total / members.length);
}

export function subjectAverage(students: Student[], subject: Subject): number {
  if (students.length === 0) return 0;
  let total = 0;
  for (const student of students) total += student.scores[subject];
  return Math.floor(total / students.length);
}

export function classSubjectAverage(students: Student[], className: string, subject: Subject): number {
  const members = classStudents(students, className);
  if (members.length === 0) return 0;
  let total = 0;
  for (const student of members) total += student.scores[subject];
  return Math.floor(total / members.length);
}

export function rankStudents(students: Student[]): RankingRow[] {
  const ranked: RankingRow[] = [];
  for (const student of students) {
    ranked.push({ student, total: totalOf(student), average: studentAverage(student), rank: 0 });
  }
  ranked.sort((a: RankingRow, b: RankingRow): number => {
    if (b.total !== a.total) return b.total - a.total;
    return a.student.id < b.student.id ? -1 : 1;
  });
  let rank = 1;
  for (const row of ranked) {
    row.rank = rank;
    rank += 1;
  }
  return ranked;
}

export function topOfSubject(students: Student[], subject: Subject): Student | null {
  let best: Student | null = null;
  let bestScore = -1;
  for (const student of students) {
    const score = student.scores[subject];
    if (score > bestScore) {
      bestScore = score;
      best = student;
    }
  }
  return best;
}

export function passingCount(students: Student[], passLine: number): number {
  let count = 0;
  for (const student of students) {
    let passed = true;
    for (const subject of Subjects) {
      if (student.scores[subject] < passLine) passed = false;
    }
    if (passed) count += 1;
  }
  return count;
}
