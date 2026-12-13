// Reading-processing module: converts integer temperatures into text, grades them by rule, and tallies the alert count.
import type { Alert, Reading, Rule, Severity, Summary } from "./models.ts";

export const COLD_RULE: Rule = { lowTenths: 0, highTenths: 20 };
export const FREEZER_RULE: Rule = { lowTenths: -200, highTenths: -180 };

export function celsiusText(tenths: number): string {
  const negative = tenths < 0;
  const abs = negative ? -tenths : tenths;
  const whole = Math.floor(abs / 10);
  const frac = abs % 10;
  return (negative ? "-" : "") + whole + "." + frac;
}

export function severityOf(reading: Reading, rule: Rule): Severity {
  const value = reading.celsiusTenths;
  if (value < rule.lowTenths - 20 || value > rule.highTenths + 10) return "危险";
  if (value < rule.lowTenths || value > rule.highTenths) return "偏高";
  return "正常";
}

export function alertFor(reading: Reading, rule: Rule): Alert {
  const severity = severityOf(reading, rule);
  return {
    sensorId: reading.sensorId,
    severity,
    text: reading.sensorId + " " + celsiusText(reading.celsiusTenths) + "C 湿度 " + reading.humidityPct + "% " + severity,
  };
}

export function summarize(alerts: Alert[]): Summary {
  let normal = 0;
  let warn = 0;
  let danger = 0;
  for (const alert of alerts) {
    if (alert.severity === "危险") danger += 1;
    else if (alert.severity === "偏高") warn += 1;
    else normal += 1;
  }
  return { total: alerts.length, normal, warn, danger };
}

export function hottestSensor(readings: Reading[]): string {
  if (readings.length === 0) return "无";
  let best = readings[0];
  for (const reading of readings) {
    if (reading.celsiusTenths > best.celsiusTenths) best = reading;
  }
  return best.sensorId;
}

export function averageTenths(readings: Reading[]): number {
  let total = 0;
  for (const reading of readings) total += reading.celsiusTenths;
  if (readings.length === 0) return 0;
  return Math.floor(total / readings.length);
}
