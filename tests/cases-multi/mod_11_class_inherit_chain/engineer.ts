// Engineer module: extends the employee base class, adding a technical allowance by skill level and on-duty status.
import { Employee } from "./base.ts";

export class Engineer extends Employee {
  level: number;
  onCall: boolean;

  constructor(
    name: string,
    baseSalary: number,
    years: number,
    level: number,
    onCall: boolean,
  ) {
    super(name, baseSalary, years);
    this.level = level;
    this.onCall = onCall;
  }

  techAllowance(): number {
    return this.level * 160 + (this.onCall ? 350 : 0);
  }

  role(): string {
    return "engineer";
  }

  monthlyPay(): number {
    return super.monthlyPay() + this.techAllowance();
  }
}
