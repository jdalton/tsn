// Tech lead module: adds a team allowance on top of engineer, forming a three-level inheritance chain.
import { Engineer } from "./engineer.ts";

export class TechLead extends Engineer {
  teamSize: number;

  constructor(
    name: string,
    baseSalary: number,
    years: number,
    level: number,
    onCall: boolean,
    teamSize: number,
  ) {
    super(name, baseSalary, years, level, onCall);
    this.teamSize = teamSize;
  }

  teamAllowance(): number {
    return this.teamSize * 220;
  }

  role(): string {
    return "lead";
  }

  monthlyPay(): number {
    return super.monthlyPay() + this.teamAllowance();
  }
}
