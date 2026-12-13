// Sensor type model module: declares only the types for readings, rules, alerts and summaries, exporting no runtime values.
export interface Reading {
  sensorId: string;
  celsiusTenths: number;
  humidityPct: number;
}

export type Severity = "正常" | "偏高" | "危险";

export interface Rule {
  lowTenths: number;
  highTenths: number;
}

export interface Alert {
  sensorId: string;
  severity: Severity;
  text: string;
}

export interface Summary {
  total: number;
  normal: number;
  warn: number;
  danger: number;
}
