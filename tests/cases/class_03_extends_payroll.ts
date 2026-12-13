// Test extends inheritance: an employee base class shares fields and salary computation with engineer and manager subclasses.
class Employee {
  name: string;
  baseSalary: number;
  years: number;

  constructor(name: string, baseSalary: number, years: number) {
    this.name = name;
    this.baseSalary = baseSalary;
    this.years = years;
  }

  seniorityBonus(): number {
    return Math.min(this.years, 10) * 150;
  }

  monthlyPay(): number {
    return this.baseSalary + this.seniorityBonus();
  }

  label(): string {
    return this.name + "/" + this.monthlyPay();
  }
}

class Engineer extends Employee {
  level: number;
  onCall: boolean;

  constructor(name: string, baseSalary: number, years: number, level: number, onCall: boolean) {
    super(name, baseSalary, years);
    this.level = level;
    this.onCall = onCall;
  }

  techAllowance(): number {
    return this.level * 180 + (this.onCall ? 400 : 0);
  }

  totalComp(): number {
    return this.monthlyPay() + this.techAllowance();
  }
}

class Manager extends Employee {
  reports: number;

  constructor(name: string, baseSalary: number, years: number, reports: number) {
    super(name, baseSalary, years);
    this.reports = reports;
  }

  teamBonus(): number {
    return this.reports * 90;
  }
}

const staff: Employee[] = [];
for (let i = 0; i < 14; i++) {
  if (i % 3 === 0) staff.push(new Engineer("eng" + i, 4000 + i * 70, i % 12, (i % 4) + 1, i % 2 === 0));
  else if (i % 3 === 1) staff.push(new Manager("mgr" + i, 5200 + i * 60, i % 9, (i % 6) + 1));
  else staff.push(new Employee("ops" + i, 3000 + i * 50, i % 15));
}
let payroll = 0;
let engineers = 0;
let managers = 0;
for (const person of staff) {
  payroll += person.monthlyPay();
  if (person instanceof Engineer) {
    engineers += 1;
    payroll += person.techAllowance();
  } else if (person instanceof Manager) {
    managers += 1;
    payroll += person.teamBonus();
  }
  console.log(person.label());
}
console.log("people", staff.length, "payroll", payroll);
console.log("engineers", engineers, "managers", managers, "first", staff[0].label());
