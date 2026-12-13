export {};
import shp from "shp";
console.log(shp.inc(1), shp.named(), shp.twice(4), shp.alias(10), shp.alias === shp.inc);
console.log(Object.keys(shp).join(","), (shp.inc as any).mode);
