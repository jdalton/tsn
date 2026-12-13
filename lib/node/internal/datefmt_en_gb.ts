// Intl.DateTimeFormat / toLocale*String in en-GB: its tables (./datefmt_gb_tables.ts, made by rt/tools/intl/gen.mjs),
// handed to ./datefmt.ts (setGbTables); the locale itself is ./datefmt_x.ts's. Loaded when a program's text names en-GB
// (src/nodelib.rs ON_DEMAND_BY), so other programs (pi) do not carry the tables; without it en-GB dates are refused.
import { setGbTables } from "./datefmt.ts";
import { gbTablesLoaded } from "./datefmt_x.ts";
import { GB_DATE_PAT, GB_DATE_JOIN, GB_TIME_PAT, GB_EXCEPT_PAT, GB_STYLE_PAT } from "./datefmt_gb_tables.ts";

setGbTables([GB_DATE_PAT, GB_DATE_JOIN, GB_TIME_PAT, GB_EXCEPT_PAT, GB_STYLE_PAT]);
gbTablesLoaded();
