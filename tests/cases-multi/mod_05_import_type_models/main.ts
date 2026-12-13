// Tests import type: types are brought in only via import type from models, and at runtime only the value functions in sensors are called.
import type { Alert, Reading, Rule, Severity, Summary } from "./models.ts";
import { COLD_RULE, FREEZER_RULE, alertFor, averageTenths, celsiusText, hottestSensor, severityOf, summarize } from "./sensors.ts";

interface Zone {
  name: string;
  rule: Rule;
  baseTenths: number;
}

const zones: Zone[] = [
  { name: "冷藏区", rule: COLD_RULE, baseTenths: 30 },
  { name: "冷冻区", rule: FREEZER_RULE, baseTenths: -195 },
];

const readings: Reading[] = [];
for (let i = 0; i < 8; i++) {
  const zone = zones[i % zones.length];
  const drift = (i % 4) * 18 - (i % 3) * 11;
  readings.push({
    sensorId: "T" + (i + 1),
    celsiusTenths: zone.baseTenths + drift,
    humidityPct: 52 + i * 3,
  });
}

const alerts: Alert[] = [];
for (let i = 0; i < readings.length; i++) {
  const rule = zones[i % zones.length].rule;
  const severity: Severity = severityOf(readings[i], rule);
  const alert = alertFor(readings[i], rule);
  alerts.push(alert);
  console.log(alert.text + " 等级=" + severity);
}

const summary: Summary = summarize(alerts);
console.log("----------");
console.log("读数总数 " + summary.total);
console.log("正常 " + summary.normal + "，偏高 " + summary.warn + "，危险 " + summary.danger);
console.log("平均温度 " + celsiusText(averageTenths(readings)) + "C");
console.log("最热传感器 " + hottestSensor(readings));

let humidTotal = 0;
for (const reading of readings) humidTotal += reading.humidityPct;
console.log("平均湿度 " + Math.floor(humidTotal / readings.length) + "%");

if (summary.danger > 0) {
  console.log("处理建议 立即检查制冷机组并转移危险区货物");
} else if (summary.warn > 0) {
  console.log("处理建议 加强巡检并记录温度趋势");
} else {
  console.log("处理建议 维持当前运行参数");
}
