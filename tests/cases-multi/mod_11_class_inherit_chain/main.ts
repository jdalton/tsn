// Tests three-level class inheritance across files: employee, engineer and tech lead are spread across three modules, and main builds a table to tally salaries.
import { Employee } from "./base.ts";
import { Engineer } from "./engineer.ts";
import { TechLead } from "./lead.ts";

const staff: Employee[] = [
  new Employee("安", 3200, 2),
  new Engineer("博", 4200, 4, 2, false),
  new TechLead("陈", 5000, 6, 3, true, 4),
  new Employee("丁", 3600, 11),
  new Engineer("欧", 4500, 8, 3, true),
  new TechLead("冯", 5400, 12, 4, false, 7),
  new Engineer("顾", 3900, 1, 1, false),
];

const engineeringPay: number[] = [];
let payroll = 0;
let leads = 0;

for (const person of staff) {
  payroll += person.monthlyPay();
  if (person instanceof TechLead) {
    leads += 1;
    engineeringPay.push(person.monthlyPay());
  } else if (person instanceof Engineer) {
    engineeringPay.push(person.monthlyPay());
  }
  console.log(person.summary());
}

let engineeringTotal = 0;
for (const pay of engineeringPay) {
  engineeringTotal += pay;
}

console.log("人数", staff.length, "工资总额", payroll, "主管数", leads);
console.log(
  "工程岗人数",
  engineeringPay.length,
  "工程岗均薪",
  Math.floor(engineeringTotal / engineeringPay.length),
);

const firstLead = staff[2];
if (firstLead instanceof TechLead) {
  console.log("主管", firstLead.name, "团队津贴", firstLead.teamAllowance());
  console.log("主管", firstLead.name, "技术津贴", firstLead.techAllowance());
  console.log("主管继承链", "TechLead", "->", "Engineer", "->", "Employee");
}

const plain = new Employee("未", 3000, 0);
console.log("基类直算", plain.monthlyPay(), "工龄补贴", plain.seniorityBonus());
const tester = new Engineer("测", 4000, 3, 2, true);
console.log("工程师月薪", tester.monthlyPay(), "技术津贴", tester.techAllowance());
