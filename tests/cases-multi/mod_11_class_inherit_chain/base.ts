// Employee base class module: defines name, base salary and years of service, providing the base monthly salary and seniority allowance.
export class Employee {
  name: string;
  baseSalary: number;
  years: number;

  constructor(name: string, baseSalary: number, years: number) {
    this.name = name;
    this.baseSalary = baseSalary;
    this.years = years;
  }

  seniorityBonus(): number {
    const capped = this.years > 10 ? 10 : this.years;
    return capped * 120;
  }

  monthlyPay(): number {
    return this.baseSalary + this.seniorityBonus();
  }

  role(): string {
    return "employee";
  }

  summary(): string {
    return this.name + "(" + this.role() + ") 月薪 " + this.monthlyPay();
  }
}

export function clampYears(years: number): number {
  if (years < 0) return 0;
  if (years > 20) return 20;
  return years;
}
