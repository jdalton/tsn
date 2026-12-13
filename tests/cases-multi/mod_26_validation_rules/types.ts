// Validation type module: defines the single-field rule signature, the field report and the form summary structure.
export type FieldRule = (value: string) => string[];

export interface FieldReport {
  field: string;
  value: string;
  errors: string[];
}

export interface FormReport {
  reports: FieldReport[];
  errorCount: number;
  passed: boolean;
}

export interface FormInput {
  name: string;
  email: string;
  password: string;
}
