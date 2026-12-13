// Tests the cross-file student-record report: student defines types and subjects, grades computes class/subject scores, report lays out, and main prints class rankings.
import type { Student } from "./student.ts";
import { Subjects, createStudent } from "./student.ts";
import type { RankingRow } from "./grades.ts";
import {
  classAverage,
  classStudents,
  passingCount,
  rankStudents,
  studentAverage,
  topOfSubject,
  totalOf,
} from "./grades.ts";
import { classReport, formatRankingRow, formatScoreLine, subjectReport, subjectSummary } from "./report.ts";

const students: Student[] = [
  createStudent("S101", "安然", "一班", 92, 88, 95),
  createStudent("S102", "白露", "一班", 78, 91, 84),
  createStudent("S103", "陈墨", "一班", 65, 72, 58),
  createStudent("S104", "杜鹃", "一班", 88, 79, 90),
  createStudent("S105", "方舟", "一班", 55, 60, 62),
  createStudent("S201", "高远", "二班", 96, 94, 91),
  createStudent("S202", "何夕", "二班", 73, 85, 77),
  createStudent("S203", "江南", "二班", 81, 68, 74),
  createStudent("S204", "孔明", "二班", 90, 89, 87),
  createStudent("S205", "林夕", "二班", 60, 58, 66),
];

const classes = ["一班", "二班"];

console.log("=== 学籍成绩报表 ===");
console.log("学生总数 " + students.length + " 科目 " + Subjects.length);

console.log("-- 成绩明细 --");
for (const student of students) {
  console.log(formatScoreLine(student));
}

const ranked: RankingRow[] = rankStudents(students);
console.log("-- 年级排名 --");
for (const row of ranked) {
  console.log(formatRankingRow(row));
}

console.log("-- 班级汇总 --");
for (const className of classes) {
  const lines = classReport(students, className);
  for (const line of lines) {
    console.log(line);
  }
}

console.log("-- 科目汇总 --");
for (const line of subjectReport(students)) {
  console.log(line);
}
for (const subject of Subjects) {
  console.log(subjectSummary(students, subject));
}

console.log("-- 单项与达标 --");
for (const subject of Subjects) {
  const top = topOfSubject(students, subject);
  console.log("单科第一 " + (top === null ? "无" : top.name + "(" + top.id + ")"));
}
const passLine = 60;
console.log("全科及格人数 " + passingCount(students, passLine) + " 及格线 " + passLine);

const best = ranked[0];
const worst = ranked[ranked.length - 1];
console.log("年级第一 " + best.student.name + " 总分 " + best.total);
console.log("年级末位 " + worst.student.name + " 总分 " + worst.total);

for (const className of classes) {
  const members = classStudents(students, className);
  let total = 0;
  for (const student of members) total += totalOf(student);
  const avg = classAverage(students, className);
  console.log(className + " 总分 " + total + " 均分 " + avg + " 人数 " + members.length);
}

console.log("最高个人均分 " + studentAverage(best.student));
