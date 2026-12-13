// Report module: assembles rankings and class/subject summaries into aligned text lines, responsible only for display format, not for grade calculation.
import type { Student, Subject } from "./student.ts";
import { Subjects, subjectLabel } from "./student.ts";
import type { RankingRow } from "./grades.ts";
import { classAverage, classSubjectAverage, classStudents, subjectAverage } from "./grades.ts";

export function padRight(text: string, width: number): string {
  let padded = text;
  while (padded.length < width) padded += " ";
  return padded;
}

export function formatRankingRow(row: RankingRow): string {
  const id = padRight(row.student.id, 5);
  const name = padRight(row.student.name, 6);
  const klass = padRight(row.student.className, 4);
  return "#" + row.rank + " " + id + name + klass + " 总分 " + row.total + " 均分 " + row.average;
}

export function formatScoreLine(student: Student): string {
  const parts: string[] = [];
  for (const subject of Subjects) {
    parts.push(subjectLabel(subject) + " " + student.scores[subject]);
  }
  return student.id + " " + student.name + " " + parts.join(" / ");
}

export function classReport(students: Student[], className: string): string[] {
  const members = classStudents(students, className);
  const lines: string[] = [];
  lines.push("班级 " + className + " 人数 " + members.length + " 班级均分 " + classAverage(students, className));
  for (const subject of Subjects) {
    lines.push(
      "  " + subjectLabel(subject) + " 均分 " + classSubjectAverage(students, className, subject),
    );
  }
  return lines;
}

export function subjectReport(students: Student[]): string[] {
  const lines: string[] = [];
  for (const subject of Subjects) {
    lines.push(subjectLabel(subject) + " 年级均分 " + subjectAverage(students, subject));
  }
  return lines;
}

export function subjectSummary(students: Student[], subject: Subject): string {
  const average = subjectAverage(students, subject);
  let highest = 0;
  let lowest = 100;
  for (const student of students) {
    const score = student.scores[subject];
    if (score > highest) highest = score;
    if (score < lowest) lowest = score;
  }
  return subjectLabel(subject) + " 均分 " + average + " 最高 " + highest + " 最低 " + lowest;
}
