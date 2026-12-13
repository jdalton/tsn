// Zone rate module: maps cities to billing zones, and provides the first weight, additional weight and remote-area surcharge.
export type Zone = "同城" | "省内" | "跨省" | "偏远";

export function zoneFor(city: string): Zone {
  if (city === "上海" || city === "苏州") return "同城";
  if (city === "杭州" || city === "南京" || city === "合肥") return "省内";
  if (city === "北京" || city === "广州" || city === "成都") return "跨省";
  return "偏远";
}

export function baseRateCents(zone: Zone): number {
  switch (zone) {
    case "同城":
      return 800;
    case "省内":
      return 1000;
    case "跨省":
      return 1500;
    default:
      return 2200;
  }
}

export function extraRateCents(zone: Zone): number {
  switch (zone) {
    case "同城":
      return 200;
    case "省内":
      return 300;
    case "跨省":
      return 500;
    default:
      return 800;
  }
}

export function remoteSurchargeCents(zone: Zone): number {
  if (zone === "偏远") return 800;
  return 0;
}
