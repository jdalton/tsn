// Tests shorthand properties: assemble employee records from same-named local variables and total department salaries.
interface Employee {
  id: number;
  name: string;
  dept: string;
  salary: number;
  active: boolean;
}

function makeEmployee(id: number, name: string, dept: string, salary: number): Employee {
  const active = salary > 0;
  return { id, name, dept, salary, active };
}

const staff: Employee[] = [
  makeEmployee(1, "ann", "eng", 120),
  makeEmployee(2, "ben", "eng", 95),
  makeEmployee(3, "cara", "sales", 80),
  makeEmployee(4, "dan", "sales", 0),
  makeEmployee(5, "eve", "ops", 70),
];

function byDept(items: Employee[], dept: string): Employee[] {
  const out: Employee[] = [];
  for (const item of items) {
    if (item.dept === dept) out.push(item);
  }
  return out;
}

const depts: string[] = ["eng", "sales", "ops"];
let payroll = 0;
for (const dept of depts) {
  const group = byDept(staff, dept);
  let pay = 0;
  let activeCount = 0;
  for (const e of group) {
    pay += e.salary;
    if (e.active) activeCount++;
  }
  payroll += pay;
  console.log("dept " + dept + " headcount " + group.length + " active " + activeCount + " pay " + pay);
}

const first = staff[0];
const { id, name, dept } = first;
const tag = { id, name, dept };
console.log("tag " + tag.id + " " + tag.name + " " + tag.dept);
console.log("payroll " + payroll + " staff " + staff.length);
