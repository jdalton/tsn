// tsn2_date.h — the global Date (ECMA-262 21.4), byte-identical to Node (V8). Included by tsn2_lib.h.
//
// A port of v1's lib/classes/date.ts (written rule by rule against V8): calendar math, the V8-compatible string parser
// (ISO format first, then the legacy fallback rules), and the output formats.
//
// A Date is an object (one inline slot for named properties, like Map / Set) followed by its time value: milliseconds
// since 1970-01-01T00:00:00Z, NaN for an invalid date.
//
// Local time: offsets come from the C library (localtime_r, tm_gmtoff). Node uses its own ICU data, so only verified time
// zones (rt/tsn_tznames.h) are accepted, exactly as v1 (rt/tsn_time.h):
//   - TZ set: after stripping a leading ':' and 'posix/', it must be in the table, otherwise local time is unsupported;
//   - TZ not set: the zone /etc/localtime links to under zoneinfo/; no such file means UTC (Node too); a zone outside the
//     table keeps the C library's offsets but has no known full name (toString's trailing "(...)" is then unsupported).
//
// Not supported (an explicit "not supported yet" exit, never a result that differs from Node): Date() called as a
// function, toLocale*String with locales / options or in a default language other than en-US, time zone full names
// that are unknown or unverified for the year asked.
#ifndef TSN2_DATE_H
#define TSN2_DATE_H
#include <unistd.h>
#include <errno.h>
#ifndef TSN_G
#define TSN_G static
#endif
#include "tsn_tznames.h"
#include "tsn_tzids.h"

#define TSN2_K_DATE 12
typedef struct TsnDate2 { struct TsnHC2 *hc; TsnV s0; double t; } TsnDate2;
TSN2_VAR TsnObj2 *tsn2_date_proto;
TSN2_VAR TsnHC2 *tsn2_date_root;

#define TSN2_MS_DAY 86400000.0
#define TSN2_MAX_TIME 8.64e15
// the allowed range of a local time before it is converted to UTC: one month wider than the valid range (V8's kMaxTimeBeforeUTCInMs)
#define TSN2_MAX_LOCAL (8.64e15 + 2592000000.0)

static const char *const tsn2_day_names[7] = { "Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat" };
static const char *const tsn2_month_names[12] = { "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec" };
// days in the year before the 1st of each month: common year, leap year
static const int tsn2_cum_days[2][12] = { { 0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334 }, { 0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335 } };

// ---------- calendar ----------

// the integer part (toward zero); NaN is 0; -0 becomes +0
TSN2_FN double tsn2_dt_toint(double x) { return tsn2_toint_d(x); }
// TimeClip: finite and |t| <= 8.64e15, integer part; anything else is NaN
TSN2_FN double tsn2_timeclip(double t) { if (!(t >= -TSN2_MAX_TIME && t <= TSN2_MAX_TIME)) return NAN; return (double)(int64_t)t; }
// floor(t / k) of a whole number of milliseconds (trunc, floor and fmod are libc calls)
static inline int64_t tsn2_fdiv(double t, int64_t k) { int64_t i = (int64_t)t, q = i / k; return q - (i - q * k < 0); }
TSN2_FN bool tsn2_isleap(double yd) { int64_t y = (int64_t)yd; return (y & 3) == 0 && (y % 100 != 0 || y % 400 == 0); }
// days from 1970-01-01 to the 1st of month m (0..11) of year y, with V8's algorithm (the year is shifted positive before dividing,
// including the algorithm's own deviation for years below -399999)
TSN2_FN double tsn2_days_ym(double y, int m) {
  int64_t yd = (int64_t)y + 399999;
  int64_t d = 365 * yd + yd / 4 - yd / 100 + yd / 400 - 146816162;
  return (double)d + tsn2_cum_days[tsn2_isleap(y) ? 1 : 0][m];
}
// MakeDay: month and date may be out of range; NaN for too extreme a year / month (V8's limits), NaN or infinities
TSN2_FN double tsn2_makeday(double year, double month, double date) {
  if (!(year >= -1000000 && year <= 1000000 && month >= -10000000 && month <= 10000000)) return NAN;
  if (!isfinite(date)) return NAN;
  int64_t y = (int64_t)year, m = (int64_t)month;
  y += m / 12; m %= 12;
  if (m < 0) { m += 12; y -= 1; }
  return tsn2_days_ym((double)y, (int)m) - 1 + tsn2_dt_toint(date);
}
TSN2_FN double tsn2_maketime(double h, double m, double s, double ms) {
  if (!isfinite(h) || !isfinite(m) || !isfinite(s) || !isfinite(ms)) return NAN;
  return tsn2_dt_toint(h) * 3600000 + tsn2_dt_toint(m) * 60000 + tsn2_dt_toint(s) * 1000 + tsn2_dt_toint(ms);
}
TSN2_FN double tsn2_makedate(double day, double time) {
  if (!isfinite(day) || !isfinite(time)) return NAN;
  return day * TSN2_MS_DAY + time;
}
// days since 1970-01-01 → year, month (0-based), day (the proleptic Gregorian calendar)
TSN2_FN void tsn2_civil(double days, double *cy, int *cm, int *cd) {
  int64_t z = (int64_t)days + 719468;   // (a time value's days: at most 1e8)
  int64_t era = (z >= 0 ? z : z - 146096) / 146097;
  uint32_t doe = (uint32_t)(z - era * 146097);
  uint32_t yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
  uint32_t doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
  uint32_t mp = (5 * doy + 2) / 153;
  *cd = (int)(doy - (153 * mp + 2) / 5 + 1);
  int m = mp < 10 ? (int)mp + 3 : (int)mp - 9;
  *cy = (double)(yoe + era * 400 + (m <= 2 ? 1 : 0));
  *cm = m - 1;
}
TSN2_FN int tsn2_weekday(double days) { int w = (int)(((int64_t)days + 4) % 7); return w < 0 ? w + 7 : w; }

// ---------- time zone ----------
TSN2_VAR int tsn2_tz_state;               // 0 not resolved; 1 a verified zone; 2 offsets trusted, name unknown; 3 an unrecognized TZ spelling
TSN2_VAR const TsnTzName *tsn2_tz_entry;  // the table entry (state 1)
TSN2_FN const TsnTzName *tsn2_tz_lookup(const char *id) {
  size_t lo = 0, hi = sizeof tsn_tznames / sizeof tsn_tznames[0];
  while (lo < hi) { size_t mid = (lo + hi) / 2; int c = strcmp(id, tsn_tznames[mid].id); if (c == 0) return &tsn_tznames[mid]; if (c < 0) hi = mid; else lo = mid + 1; }
  return NULL;
}
TSN2_FN void tsn2_tz_resolve(void) {
  if (tsn2_tz_state) return;
  tzset();
  const char *tz = getenv("TZ");
  if (tz) {
    if (*tz == ':') tz++;
    if (strncmp(tz, "posix/", 6) == 0) tz += 6;
    tsn2_tz_entry = tsn2_tz_lookup(tz); tsn2_tz_state = tsn2_tz_entry ? 1 : 3;
    return;
  }
  char buf[4096]; ssize_t n = readlink("/etc/localtime", buf, sizeof buf - 1);
  if (n < 0) {
    if (errno == ENOENT) { tsn2_tz_entry = tsn2_tz_lookup("UTC"); tsn2_tz_state = tsn2_tz_entry ? 1 : 2; } else tsn2_tz_state = 2;
    return;
  }
  buf[n] = 0;
  const char *id = NULL; for (const char *p = buf; (p = strstr(p, "zoneinfo/")); p += 9) id = p + 9;
#ifdef __APPLE__
  if (!id) for (const char *p = buf; (p = strstr(p, "zoneinfo.default/")); p += 17) id = p + 17;
#endif
  if (id && strncmp(id, "posix/", 6) == 0) id += 6;
  tsn2_tz_entry = id ? tsn2_tz_lookup(id) : NULL; tsn2_tz_state = tsn2_tz_entry ? 1 : 2;
}
TSN2_FN void tsn2_tz_check(void) {
  tsn2_tz_resolve();
  if (tsn2_tz_state == 3) {
    const char *tz = getenv("TZ"); char m[400];
    snprintf(m, sizeof m, "Date in local time with TZ=%.200s (not in the verified time zone table; Node and the C library may read it differently; use a name like Asia/Shanghai)", tz ? tz : "");
    tsn2_unsup(m);
  }
}
// seconds local time is ahead of UTC at an instant (seconds since 1970)
TSN2_FN double tsn2_tz_offset_sec(double sec) {
  tsn2_tz_check();
  time_t t = (time_t)sec; struct tm tm;
  if (!localtime_r(&t, &tm)) return 0;
  return (double)tm.tm_gmtoff;
}
// whether local time at an instant is daylight saving time in ICU's terms (same rule as rt/tsn_time.h tsn_tz_isdst_at:
// compare with instants within a year whose DST flag differs; the one ahead is DST; if none differ follow the C library)
TSN2_FN bool tsn2_isdst_at(time_t t);
TSN2_FN bool tsn2_tz_isdst(double sec) { tsn2_tz_check(); return tsn2_isdst_at((time_t)sec); }
TSN2_FN bool tsn2_isdst_at(time_t t) {
  struct tm tm; if (!localtime_r(&t, &tm)) return false;
  bool found = false; long other = 0;
  for (int i = -24; i <= 24; i++) {
    if (i == 0) continue;
    time_t u = t + (time_t)i * 15 * 86400; struct tm um;
    if (!localtime_r(&u, &um) || (um.tm_isdst > 0) == (tm.tm_isdst > 0)) continue;
    if (!found || um.tm_gmtoff < other) other = um.tm_gmtoff;
    found = true;
  }
  if (!found) return tm.tm_isdst > 0;
  return tm.tm_gmtoff > other;
}
// milliseconds local time is ahead of UTC at instant t (UTC ms); instants outside the valid range ask at the boundary.
// The zone is fixed at first use, so what is remembered stays valid: for a span of three days its offset, when it is the same
// at both ends (V8 takes the offset to be constant between two such instants up to 19 days apart).
typedef struct { int64_t span; double off; } TsnTzOff2;   // span + 2^40 (0: none); NAN: the offset changes in the span
TSN2_VAR TsnTzOff2 tsn2_tz_off[64];
// whether the local zone is UTC under one of its names (offset 0 at every instant, no table needed): 0 not known yet, 1 yes, -1 no
TSN2_VAR int tsn2_tz_zero;
TSN2_FN __attribute__((noinline)) bool tsn2_tz_zero_init(void) {
  static const char *const utc[] = { "UTC", "Etc/UTC", "Etc/UCT", "Etc/Universal", "Etc/Zulu", "UCT", "Universal", "Zulu", "GMT",
                                     "Etc/GMT", "Etc/GMT0", "Etc/GMT+0", "Etc/GMT-0", "GMT0", "GMT+0", "GMT-0", "Etc/Greenwich", "Greenwich" };
  tsn2_tz_check();
  tsn2_tz_zero = -1;
  if (tsn2_tz_state == 1 && tsn2_tz_entry)
    for (size_t i = 0; i < sizeof utc / sizeof utc[0]; i++) if (strcmp(tsn2_tz_entry->id, utc[i]) == 0) { tsn2_tz_zero = 1; break; }
  return tsn2_tz_zero > 0;
}
TSN2_FNS double tsn2_offset_at(double t) {
  if (__builtin_expect(tsn2_tz_zero > 0, 1) || (!tsn2_tz_zero && tsn2_tz_zero_init())) return 0;
  double c = t;
  if (c > TSN2_MAX_TIME) c = TSN2_MAX_TIME;
  if (c < -TSN2_MAX_TIME) c = -TSN2_MAX_TIME;
  int64_t sec = tsn2_fdiv(c, 1000), span = sec >> 18;
  TsnTzOff2 *e = &tsn2_tz_off[span & 63];
  if (__builtin_expect(e->span != span + (1LL << 40), 0)) {
    double a = tsn2_tz_offset_sec((double)(span * 262144)), b = tsn2_tz_offset_sec((double)(span * 262144 + 262143));
    e->span = span + (1LL << 40); e->off = a == b ? a * 1000 : NAN;
  }
  return __builtin_expect(e->off == e->off, 1) ? e->off : tsn2_tz_offset_sec((double)sec) * 1000;
}
TSN2_FN double tsn2_to_local(double t) { return t + tsn2_offset_at(t); }
// local time → UTC. The hour skipped at a DST start and the hour repeated at its end use the offset before the transition (the spec, V8)
TSN2_FN double tsn2_to_utc(double tl) {
  double a = tsn2_offset_at(tl - TSN2_MS_DAY), b = tsn2_offset_at(tl + TSN2_MS_DAY);
  double u1 = tl - a;
  if (a == b) return u1;
  if (tsn2_offset_at(u1) == a) return u1;
  double u2 = tl - b;
  if (tsn2_offset_at(u2) == b) return u2;
  return u1;
}
TSN2_FN double tsn2_local_to_time(double tl) {
  if (!(tl >= -TSN2_MAX_LOCAL && tl <= TSN2_MAX_LOCAL)) return NAN;
  return tsn2_timeclip(tsn2_to_utc(trunc(tl)));
}
// V8 maps instants before 1970 / after 2038 into 2008–2035 (same leap-ness, same Jan 1 weekday) before asking "is it DST"
// (only used to pick the zone's name)
TSN2_FN double tsn2_equivalent_time(double t) {
  double days = floor(t / TSN2_MS_DAY), in_day = t - days * TSN2_MS_DAY;
  double y; int m, d; tsn2_civil(days, &y, &m, &d);
  int wd = tsn2_weekday(tsn2_days_ym(y, 0));
  int recent = (tsn2_isleap(y) ? 1956 : 1967) + ((wd * 12) % 28);
  int ey = 2008 + ((recent + 3 * 28 - 2008) % 28);
  return (tsn2_days_ym(ey, m) + d - 1) * TSN2_MS_DAY + in_day;
}
// the zone's full name at instant t (inside toString's trailing parentheses)
TSN2_FN const char *tsn2_tz_name(double t) {
  tsn2_tz_check();
  double q = t;
  if (q < 0 || q > 2147483647000.0) q = tsn2_equivalent_time(q);
  double sec = floor(q / 1000);
  double from = tsn2_tz_state == 1 ? tsn2_tz_entry->from : -1e300;
  if (sec < from) tsn2_unsup("Date.prototype.toString / toTimeString: the full name of this time zone in this year (a daylight saving time special case Node names differently)");
  const char *name = tsn2_tz_state != 1 ? "" : tsn2_tz_isdst(sec) ? tsn2_tz_entry->dst : tsn2_tz_entry->std;
  if (!*name) tsn2_unsup("Date.prototype.toString / toTimeString: the full name of the local time zone (the zone of TZ or /etc/localtime is unknown)");
  return name;
}
// whether the default language is en-US (Node / ICU: the first set of LC_ALL, LC_MESSAGES, LANG; unset, C, POSIX, C.x, en_US, en_US.x)
TSN2_FN bool tsn2_locale_en_us(void) {
  const char *v = getenv("LC_ALL"); if (!v) v = getenv("LC_MESSAGES"); if (!v) v = getenv("LANG");
  if (!v) return true;
  if (strcmp(v, "C") == 0 || strcmp(v, "POSIX") == 0 || strncmp(v, "C.", 2) == 0) return true;
  return strncmp(v, "en_US", 5) == 0 && (v[5] == 0 || v[5] == '.');
}

// ---------- output ----------
// the year in toString and friends: at least four digits, '-' when negative
TSN2_FN int tsn2_year_text(char *b, double y) { return y < 0 ? sprintf(b, "-%04lld", (long long)-y) : sprintf(b, "%04lld", (long long)y); }
// "Thu Dec 03 2026" from a (local) day number
TSN2_FN int tsn2_date_text(char *b, double days) {
  double y; int m, d; tsn2_civil(days, &y, &m, &d);
  int n = sprintf(b, "%s %s %02d ", tsn2_day_names[tsn2_weekday(days)], tsn2_month_names[m], d);
  return n + tsn2_year_text(b + n, y);
}
// "20:29:00" from milliseconds within the day
TSN2_FN int tsn2_clock_text(char *b, double in_day) {
  int h = (int)floor(in_day / 3600000), m = (int)fmod(floor(in_day / 60000), 60), s = (int)fmod(floor(in_day / 1000), 60);
  return sprintf(b, "%02d:%02d:%02d", h, m, s);
}
// "GMT+0800 (China Standard Time)"
TSN2_FN int tsn2_zone_text(char *b, size_t cap, double t, double off) {
  double mins = trunc(off / 60000); char sign = '+';
  if (mins < 0) { sign = '-'; mins = -mins; }
  return snprintf(b, cap, "GMT%c%02d%02d (%s)", sign, (int)floor(mins / 60), (int)fmod(mins, 60), tsn2_tz_name(t));
}
TSN2_FN int tsn2_iso_text(char *b, double t) {
  double days = floor(t / TSN2_MS_DAY), in_day = t - days * TSN2_MS_DAY;
  double y; int m, d; tsn2_civil(days, &y, &m, &d);
  int n = y >= 0 && y <= 9999 ? sprintf(b, "%04lld", (long long)y) : sprintf(b, "%c%06lld", y < 0 ? '-' : '+', (long long)(y < 0 ? -y : y));
  n += sprintf(b + n, "-%02d-%02dT", m + 1, d);
  n += tsn2_clock_text(b + n, in_day);
  return n + sprintf(b + n, ".%03dZ", (int)fmod(in_day, 1000));
}
// en-US "12/3/2026": BCE years have no era, just the ordinal year (year 0 is 1, year -1 is 2)
TSN2_FN int tsn2_locale_date_text(char *b, double days) {
  double y; int m, d; tsn2_civil(days, &y, &m, &d);
  return sprintf(b, "%d/%d/%lld", m + 1, d, (long long)(y > 0 ? y : 1 - y));
}
// en-US "8:29:00 PM"
TSN2_FN int tsn2_locale_time_text(char *b, double in_day) {
  int h = (int)floor(in_day / 3600000), m = (int)fmod(floor(in_day / 60000), 60), s = (int)fmod(floor(in_day / 1000), 60);
  int h12 = h % 12 == 0 ? 12 : h % 12;
  return sprintf(b, "%d:%02d:%02d %s", h12, m, s, h < 12 ? "AM" : "PM");
}
TSN2_FN TsnV tsn2_date_str(const char *b) { return tsn2_sv(tsn2_str_utf8(b, strlen(b))); }

// ---------- parsing ----------
// Like V8: first the standard format (the ISO 8601 subset YYYY-MM-DDTHH:mm:ss.sssZ and its shorter forms); from where that
// fails, the loose legacy rules ("Dec 25, 1995", "Wed, 21 Oct 2015 07:28:00 GMT", "12/25/1995 10:00 PM", ...).
enum { TSN2_DT_END, TSN2_DT_NUM, TSN2_DT_SYM, TSN2_DT_WS, TSN2_DT_WORD, TSN2_DT_OTHER };
enum { TSN2_DW_NONE, TSN2_DW_MONTH, TSN2_DW_AMPM, TSN2_DW_ZONE, TSN2_DW_T };
#define TSN2_DT_NONE (-1.0)
// recognized words: first three letters (lowercase, 0-padded), kind, value. Month names may be longer than three letters, others not.
static const int tsn2_dt_words[][5] = {
  { 'j', 'a', 'n', TSN2_DW_MONTH, 1 }, { 'f', 'e', 'b', TSN2_DW_MONTH, 2 }, { 'm', 'a', 'r', TSN2_DW_MONTH, 3 }, { 'a', 'p', 'r', TSN2_DW_MONTH, 4 },
  { 'm', 'a', 'y', TSN2_DW_MONTH, 5 }, { 'j', 'u', 'n', TSN2_DW_MONTH, 6 }, { 'j', 'u', 'l', TSN2_DW_MONTH, 7 }, { 'a', 'u', 'g', TSN2_DW_MONTH, 8 },
  { 's', 'e', 'p', TSN2_DW_MONTH, 9 }, { 'o', 'c', 't', TSN2_DW_MONTH, 10 }, { 'n', 'o', 'v', TSN2_DW_MONTH, 11 }, { 'd', 'e', 'c', TSN2_DW_MONTH, 12 },
  { 'a', 'm', 0, TSN2_DW_AMPM, 0 }, { 'p', 'm', 0, TSN2_DW_AMPM, 12 },
  { 'u', 't', 0, TSN2_DW_ZONE, 0 }, { 'u', 't', 'c', TSN2_DW_ZONE, 0 }, { 'z', 0, 0, TSN2_DW_ZONE, 0 }, { 'g', 'm', 't', TSN2_DW_ZONE, 0 },
  { 'c', 'd', 't', TSN2_DW_ZONE, -5 }, { 'c', 's', 't', TSN2_DW_ZONE, -6 }, { 'e', 'd', 't', TSN2_DW_ZONE, -4 }, { 'e', 's', 't', TSN2_DW_ZONE, -5 },
  { 'm', 'd', 't', TSN2_DW_ZONE, -6 }, { 'm', 's', 't', TSN2_DW_ZONE, -7 }, { 'p', 'd', 't', TSN2_DW_ZONE, -7 }, { 'p', 's', 't', TSN2_DW_ZONE, -8 },
  { 't', 0, 0, TSN2_DW_T, 0 },
};
typedef struct { int kind; double a, b; uint32_t len; } TsnDTok2;   // a: number value / symbol / word kind; b: word value; len: units
typedef struct {
  TsnDTok2 *tk; uint32_t ntk, pos;
  double day[4]; int nday; double named_month; bool iso;   // date numbers, named month, fully read in the standard format
  double time[5]; int ntime; double hour_offset;           // hour, minute, second, ms; AM/PM
  double tz_sign, tz_hour, tz_min;
} TsnDP2;

TSN2_FN void tsn2_dp_push(TsnDP2 *p, int kind, double a, double b, uint32_t len) { TsnDTok2 *t = &p->tk[p->ntk++]; t->kind = kind; t->a = a; t->b = b; t->len = len; }
TSN2_FN void tsn2_dp_tokenize(TsnDP2 *p, TsnStr2 *f) {
  uint32_t n = f->len;
  for (uint32_t i = 0; i < n; i++) if (tsn2_cu(f, i) == 0) { n = i; break; }   // V8 stops at a NUL
  p->tk = (TsnDTok2 *)malloc(sizeof(TsnDTok2) * (n + 1)); p->ntk = 0;
  uint32_t i = 0;
  while (i < n) {
    uint16_t c = tsn2_cu(f, i);
    if (c >= '0' && c <= '9') {
      uint32_t start = i;
      while (i < n && tsn2_cu(f, i) == '0') i++;
      double v = 0; int k = 0;
      while (i < n) { uint16_t d = tsn2_cu(f, i); if (d < '0' || d > '9') break; if (k < 9) v = v * 10 + (d - '0'); k++; i++; }
      tsn2_dp_push(p, TSN2_DT_NUM, v, 0, i - start);
    } else if (c == ':' || c == '-' || c == '+' || c == '.' || c == ')') {
      i++; tsn2_dp_push(p, TSN2_DT_SYM, c, 0, 1);
    } else if (c >= 65 && !tsn2_is_jsws(c)) {
      int p0 = 0, p1 = 0, p2 = 0; uint32_t len = 0;
      while (i < n) {
        uint16_t d = tsn2_cu(f, i);
        if (d < 65 || tsn2_is_jsws(d)) break;
        if (len == 0) p0 = d | 0x20; else if (len == 1) p1 = d | 0x20; else if (len == 2) p2 = d | 0x20;
        len++; i++;
      }
      int type = TSN2_DW_NONE, value = 0;
      for (size_t w = 0; w < sizeof tsn2_dt_words / sizeof tsn2_dt_words[0]; w++) {
        const int *e = tsn2_dt_words[w];
        if (e[0] == p0 && e[1] == p1 && e[2] == p2 && (len <= 3 || e[3] == TSN2_DW_MONTH)) { type = e[3]; value = e[4]; break; }
      }
      tsn2_dp_push(p, TSN2_DT_WORD, type, value, len);
    } else if (tsn2_is_jsws(c)) {
      i++; tsn2_dp_push(p, TSN2_DT_WS, 0, 0, 1);
    } else if (c == '(') {
      int balance = 0;   // skip a parenthesized comment (they nest)
      for (;;) {
        uint16_t d = tsn2_cu(f, i);
        if (d == ')') balance--; else if (d == '(') balance++;
        i++;
        if (!(balance > 0 && i < n)) break;
      }
      tsn2_dp_push(p, TSN2_DT_OTHER, 0, 0, 0);
    } else {
      i++; tsn2_dp_push(p, TSN2_DT_OTHER, 0, 0, 0);
    }
  }
  tsn2_dp_push(p, TSN2_DT_END, 0, 0, 0);
}
// consume the current token, return its index (stays at the end)
TSN2_FN uint32_t tsn2_dp_next(TsnDP2 *p) { uint32_t q = p->pos; if (p->tk[q].kind != TSN2_DT_END) p->pos = q + 1; return q; }
TSN2_FN bool tsn2_dp_isnum(TsnDP2 *p) { return p->tk[p->pos].kind == TSN2_DT_NUM; }
TSN2_FN bool tsn2_dp_fixed(TsnDP2 *p, uint32_t n) { return p->tk[p->pos].kind == TSN2_DT_NUM && p->tk[p->pos].len == n; }
TSN2_FN double tsn2_dp_num(TsnDP2 *p) { return p->tk[p->pos].a; }
TSN2_FN bool tsn2_dp_issym(TsnDP2 *p, int c) { return p->tk[p->pos].kind == TSN2_DT_SYM && p->tk[p->pos].a == c; }
TSN2_FN bool tsn2_dp_issign(TsnDP2 *p) { return tsn2_dp_issym(p, '+') || tsn2_dp_issym(p, '-'); }
TSN2_FN bool tsn2_dp_isend(TsnDP2 *p) { return p->tk[p->pos].kind == TSN2_DT_END; }
TSN2_FN bool tsn2_dp_isz(TsnDP2 *p) { TsnDTok2 *t = &p->tk[p->pos]; return t->kind == TSN2_DT_WORD && t->a == TSN2_DW_ZONE && t->len == 1; }
TSN2_FN bool tsn2_dp_skipsym(TsnDP2 *p, int c) { if (tsn2_dp_issym(p, c)) { tsn2_dp_next(p); return true; } return false; }
// fractional seconds: the first three digits only (no rounding)
TSN2_FN double tsn2_dp_millis(TsnDP2 *p, uint32_t q) {
  double v = p->tk[q].a; uint32_t len = p->tk[q].len;
  if (len == 1) return v * 100;
  if (len == 2) return v * 10;
  if (len > 3) {
    if (len > 9) len = 9;
    double factor = 1;
    while (len > 3) { factor *= 10; len--; }
    v = trunc(v / factor);
  }
  return v;
}
TSN2_FN bool tsn2_dp_timeadd(TsnDP2 *p, double n) { if (p->ntime < 4) { p->time[p->ntime++] = n; return true; } return false; }
TSN2_FN bool tsn2_dp_timeaddfinal(TsnDP2 *p, double n) { if (!tsn2_dp_timeadd(p, n)) return false; while (p->ntime < 4) p->time[p->ntime++] = 0; return true; }
// whether the next missing time component can be n: minute and second 0..59, ms 0..999
TSN2_FN bool tsn2_dp_timeexpects(TsnDP2 *p, double n) {
  int k = p->ntime;
  return (k == 1 && n >= 0 && n <= 59) || (k == 2 && n >= 0 && n <= 59) || (k == 3 && n >= 0 && n <= 999);
}
TSN2_FN void tsn2_dp_tzset(TsnDP2 *p, double hours) { p->tz_sign = hours < 0 ? -1 : 1; p->tz_hour = hours < 0 ? -hours : hours; p->tz_min = 0; }

// the standard format. Returns -1 "definitely invalid"; -2 fully read; otherwise the token index where the legacy rules continue
// (that token is already consumed)
TSN2_FN int64_t tsn2_dp_es5(TsnDP2 *p) {
  if (tsn2_dp_issign(p)) {
    uint32_t sign_at = tsn2_dp_next(p);
    if (!tsn2_dp_fixed(p, 6)) return sign_at;
    double sign = p->tk[sign_at].a == '+' ? 1 : -1;
    double year = p->tk[tsn2_dp_next(p)].a;
    if (sign < 0 && year == 0) return sign_at;
    p->day[p->nday++] = sign * year;
  } else if (tsn2_dp_fixed(p, 4)) {
    p->day[p->nday++] = p->tk[tsn2_dp_next(p)].a;
  } else {
    return tsn2_dp_next(p);
  }
  if (tsn2_dp_skipsym(p, '-')) {
    if (!tsn2_dp_fixed(p, 2) || tsn2_dp_num(p) < 1 || tsn2_dp_num(p) > 12) return tsn2_dp_next(p);
    p->day[p->nday++] = p->tk[tsn2_dp_next(p)].a;
    if (tsn2_dp_skipsym(p, '-')) {
      if (!tsn2_dp_fixed(p, 2) || tsn2_dp_num(p) < 1 || tsn2_dp_num(p) > 31) return tsn2_dp_next(p);
      p->day[p->nday++] = p->tk[tsn2_dp_next(p)].a;
    }
  }
  TsnDTok2 *cur = &p->tk[p->pos];
  if (!(cur->kind == TSN2_DT_WORD && cur->a == TSN2_DW_T)) {
    if (!tsn2_dp_isend(p)) return tsn2_dp_next(p);
  } else {
    tsn2_dp_next(p);
    if (!tsn2_dp_fixed(p, 2) || tsn2_dp_num(p) > 24) return -1;
    bool is24 = tsn2_dp_num(p) == 24;
    p->time[p->ntime++] = p->tk[tsn2_dp_next(p)].a;
    if (!tsn2_dp_skipsym(p, ':')) return -1;
    if (!tsn2_dp_fixed(p, 2) || tsn2_dp_num(p) > 59 || (is24 && tsn2_dp_num(p) > 0)) return -1;
    p->time[p->ntime++] = p->tk[tsn2_dp_next(p)].a;
    if (tsn2_dp_skipsym(p, ':')) {
      if (!tsn2_dp_fixed(p, 2) || tsn2_dp_num(p) > 59 || (is24 && tsn2_dp_num(p) > 0)) return -1;
      p->time[p->ntime++] = p->tk[tsn2_dp_next(p)].a;
      if (tsn2_dp_skipsym(p, '.')) {
        if (!tsn2_dp_isnum(p) || (is24 && tsn2_dp_num(p) > 0)) return -1;
        p->time[p->ntime++] = tsn2_dp_millis(p, tsn2_dp_next(p));
      }
    }
    if (tsn2_dp_isz(p)) {
      tsn2_dp_next(p); tsn2_dp_tzset(p, 0);
    } else if (tsn2_dp_issign(p)) {
      p->tz_sign = p->tk[tsn2_dp_next(p)].a == '+' ? 1 : -1;
      if (tsn2_dp_fixed(p, 4)) {
        double hm = p->tk[tsn2_dp_next(p)].a, h = floor(hm / 100), m = fmod(hm, 100);
        if (h > 23 || m > 59) return -1;
        p->tz_hour = h; p->tz_min = m;
      } else {
        if (!tsn2_dp_fixed(p, 2) || tsn2_dp_num(p) > 23) return -1;
        p->tz_hour = p->tk[tsn2_dp_next(p)].a;
        if (!tsn2_dp_skipsym(p, ':')) return -1;
        if (!tsn2_dp_fixed(p, 2) || tsn2_dp_num(p) > 59) return -1;
        p->tz_min = p->tk[tsn2_dp_next(p)].a;
      }
    }
    if (!tsn2_dp_isend(p)) return -1;
  }
  // a date without a time is UTC; a time without a zone is local time
  if (p->tz_hour == TSN2_DT_NONE && p->ntime == 0) tsn2_dp_tzset(p, 0);
  p->iso = true;
  return -2;
}
// the legacy rules, token by token from index at. false: invalid
TSN2_FN bool tsn2_dp_legacy(TsnDP2 *p, uint32_t at) {
  bool has_number = p->nday > 0;
  uint32_t q = at;
  while (p->tk[q].kind != TSN2_DT_END) {
    int kind = p->tk[q].kind;
    double a = p->tk[q].a;
    if (kind == TSN2_DT_NUM) {
      has_number = true;
      double n = a;
      if (tsn2_dp_skipsym(p, ':')) {
        if (tsn2_dp_skipsym(p, ':')) {   // n::
          if (p->ntime != 0) return false;
          p->time[p->ntime++] = n; p->time[p->ntime++] = 0;
        } else {                          // n:
          if (!tsn2_dp_timeadd(p, n)) return false;
          if (tsn2_dp_issym(p, '.')) tsn2_dp_next(p);
        }
      } else if (tsn2_dp_skipsym(p, '.') && tsn2_dp_timeexpects(p, n)) {
        tsn2_dp_timeadd(p, n);
        if (!tsn2_dp_isnum(p)) return false;
        double ms = tsn2_dp_millis(p, tsn2_dp_next(p));
        tsn2_dp_timeaddfinal(p, ms);
      } else if (p->tz_hour != TSN2_DT_NONE && p->tz_min == TSN2_DT_NONE && n >= 0 && n <= 59) {
        p->tz_min = n;
      } else if (tsn2_dp_timeexpects(p, n)) {
        tsn2_dp_timeaddfinal(p, n);
        // after a complete time only the end, whitespace, Z or a sign may follow
        int k = p->tk[p->pos].kind;
        if (!(k == TSN2_DT_END || k == TSN2_DT_WS || tsn2_dp_isz(p) || tsn2_dp_issign(p))) return false;
      } else {
        if (p->nday >= 3) return false;
        p->day[p->nday++] = n;
        tsn2_dp_skipsym(p, '-');
      }
    } else if (kind == TSN2_DT_WORD) {
      int type = (int)a; double value = p->tk[q].b;
      if (type == TSN2_DW_AMPM && p->ntime != 0) {
        p->hour_offset = value;
      } else if (type == TSN2_DW_MONTH) {
        p->named_month = value;
        tsn2_dp_skipsym(p, '-');
      } else if (type == TSN2_DW_ZONE && has_number) {
        tsn2_dp_tzset(p, value);
      } else {
        // an unknown word: not after a number, nor right before the first number
        if (has_number) return false;
        if (tsn2_dp_isnum(p)) return false;
      }
    } else if (kind == TSN2_DT_SYM && (a == '+' || a == '-') && ((p->tz_hour == 0 && p->tz_min == 0) || p->ntime != 0)) {
      // +hh:mm, +hhmm, +h after UTC or a time
      p->tz_sign = a == '+' ? 1 : -1;
      double n = 0; uint32_t length = 0;
      if (tsn2_dp_isnum(p)) { uint32_t r = tsn2_dp_next(p); length = p->tk[r].len; n = p->tk[r].a; }
      has_number = true;
      if (tsn2_dp_issym(p, ':')) { p->tz_hour = n; p->tz_min = TSN2_DT_NONE; }
      else if (length == 2 || length == 1) { p->tz_hour = n; p->tz_min = 0; }
      else if (length == 4 || length == 3) { p->tz_hour = floor(n / 100); p->tz_min = fmod(n, 100); }
      else return false;
    } else if (kind == TSN2_DT_SYM && (a == '+' || a == '-' || a == ')') && has_number) {
      return false;   // a stray sign or ')' after a number
    }
    q = tsn2_dp_next(p);
  }
  return true;
}
// combine the parts into a time value; NaN when invalid
TSN2_FN double tsn2_dp_finish(TsnDP2 *p) {
  if (p->nday < 1) return NAN;
  while (p->nday < 3) p->day[p->nday++] = 1;
  double year, month, day, c0 = p->day[0], c1 = p->day[1], c2 = p->day[2];
  int given = p->nday;
  bool c0_is_day = c0 >= 1 && c0 <= 31;
  if (p->named_month == TSN2_DT_NONE) {
    if (p->iso || !c0_is_day) { year = c0; month = c1; day = c2; }
    else { month = c0; day = c1; year = c2; }
  } else {
    month = p->named_month;
    if (!c0_is_day) { year = c0; day = c1; } else { day = c0; year = c1; }
  }
  if (given > 3) return NAN;
  if (!p->iso) {
    if (year >= 0 && year <= 49) year += 2000;
    else if (year >= 50 && year <= 99) year += 1900;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return NAN;
  while (p->ntime < 4) p->time[p->ntime++] = 0;
  double hour = p->time[0], minute = p->time[1], second = p->time[2], ms = p->time[3];
  if (p->hour_offset != TSN2_DT_NONE) {
    if (hour < 0 || hour > 12) return NAN;
    hour = fmod(hour, 12) + p->hour_offset;
  }
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59 || ms < 0 || ms > 999) {
    if (hour != 24 || minute != 0 || second != 0 || ms != 0) return NAN;   // 24:00:00.000 is allowed
  }
  double date = tsn2_makedate(tsn2_makeday(year, month - 1, day), tsn2_maketime(hour, minute, second, ms));
  if (p->tz_sign == 0) return tsn2_local_to_time(date);
  double h = p->tz_hour == TSN2_DT_NONE ? 0 : p->tz_hour, m = p->tz_min == TSN2_DT_NONE ? 0 : p->tz_min;
  // V8 computes the offset in 32-bit unsigned arithmetic; values above 2^31-1 after wraparound are invalid
  double total = fmod(h * 3600 + m * 60, 4294967296.0);
  if (total > 2147483647.0) return NAN;
  return tsn2_timeclip(date - p->tz_sign * total * 1000);
}
// the common ISO forms in UTC without the tokenizer: YYYY-MM-DD, YYYY-MM-DDTHH:MM:SSZ, YYYY-MM-DDTHH:MM:SS.sssZ (one-byte;
// hour 24, other lengths, separators, offsets and letters in lower case go the general way); false: not one of them
TSN2_FN bool tsn2_date_parse_iso(TsnStr2 *s, double *out) {
  uint32_t n = s->len, o;
  if (n != 10 && n != 20 && n != 24) return false;
  TsnStr2 *f = tsn2_flat_at(s, &o);
  if (f->kind != TSN2_S1) return false;
  const uint8_t *c = (const uint8_t *)tsn2_s1p(f) + o;
  #define TSN2_DD(i) ((unsigned)(c[i] - '0') < 10)
  #define TSN2_D2(i) ((c[i] - '0') * 10 + (c[i + 1] - '0'))
  if (!(TSN2_DD(0) && TSN2_DD(1) && TSN2_DD(2) && TSN2_DD(3) && c[4] == '-' && TSN2_DD(5) && TSN2_DD(6) && c[7] == '-' && TSN2_DD(8) && TSN2_DD(9))) return false;
  int y = TSN2_D2(0) * 100 + TSN2_D2(2), mo = TSN2_D2(5), d = TSN2_D2(8), h = 0, mi = 0, se = 0, ms = 0;
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  if (n > 10) {
    if (!(c[10] == 'T' && TSN2_DD(11) && TSN2_DD(12) && c[13] == ':' && TSN2_DD(14) && TSN2_DD(15) && c[16] == ':' && TSN2_DD(17) && TSN2_DD(18) && c[n - 1] == 'Z')) return false;
    if (n == 24 && !(c[19] == '.' && TSN2_DD(20) && TSN2_DD(21) && TSN2_DD(22))) return false;
    h = TSN2_D2(11); mi = TSN2_D2(14); se = TSN2_D2(17); ms = n == 24 ? TSN2_D2(20) * 10 + (c[22] - '0') : 0;
    if (h > 23 || mi > 59 || se > 59) return false;
  }
  #undef TSN2_DD
  #undef TSN2_D2
  *out = tsn2_timeclip(tsn2_makedate(tsn2_makeday(y, mo - 1, d), tsn2_maketime(h, mi, se, ms)));
  return true;
}
TSN2_FN double tsn2_date_parse_str(TsnStr2 *s) {
  { double v; if (tsn2_date_parse_iso(s, &v)) return v; }
  TsnDP2 p; memset(&p, 0, sizeof p);
  p.named_month = TSN2_DT_NONE; p.hour_offset = TSN2_DT_NONE; p.tz_hour = TSN2_DT_NONE; p.tz_min = TSN2_DT_NONE;
  tsn2_dp_tokenize(&p, tsn2_flat(s));
  int64_t r = tsn2_dp_es5(&p);
  double v;
  if (r == -1) v = NAN;
  else if (r >= 0 && !tsn2_dp_legacy(&p, (uint32_t)r)) v = NAN;
  else v = tsn2_dp_finish(&p);
  free(p.tk);
  return v;
}

// ---------- Date ----------
TSN2_FN double tsn2_now_ms(void) { struct timespec ts; clock_gettime(CLOCK_REALTIME, &ts); return (double)ts.tv_sec * 1000.0 + (double)(ts.tv_nsec / 1000000); }
// a Date of the built-in class with no own key (Date.prototype's methods are what a call finds: IPred::DateMaybe)
static inline bool tsn2_isdate0(TsnV v) { return tsn2_isobj(v) && tsn2_o(v)->hc == tsn2_date_root; }
TSN2_FN TsnDate2 *tsn2_this_date(TsnV t) {
  if (!tsn2_isobj(t) || tsn2_o(t)->hc->kind != TSN2_K_DATE) { tsn2_throw_type_r("%s", "this is not a Date object."); return NULL; }   // callers return
  return (TsnDate2 *)tsn2_o(t);
}
TSN2_FN TsnV tsn2_date_new(double tv, TsnObj2 *proto) {
  TsnDate2 *d = (TsnDate2 *)tsn2_alloc(TSN2_GK_OBJ, sizeof(TsnDate2));
  if (!d) tsn2_oom();
  d->hc = proto == tsn2_date_proto ? tsn2_date_root : tsn2_hc_proot(1, TSN2_K_DATE, proto);
  d->t = tv;
  return tsn2_ov((TsnObj2 *)d);
}
// the numbers of new Date(y, m, ...) / Date.UTC(y, m, ...) → a time value before the local / UTC conversion. Years 0..99 are 1900..1999.
TSN2_FN double tsn2_date_fromparts(int argc, const TsnV *argv) {
  double a[7] = { NAN, 0, 1, 0, 0, 0, 0 };
  for (int i = 0; i < argc && i < 7; i++) a[i] = tsn2_tonum(argv[i]);
  double year = a[0];
  if (year == year) { double yi = tsn2_dt_toint(year); if (yi >= 0 && yi <= 99) year = 1900 + yi; }
  return tsn2_makedate(tsn2_makeday(year, a[1], a[2]), tsn2_maketime(a[3], a[4], a[5], a[6]));
}
TSN2_FN TsnV tsn2_date_construct(struct TsnFn2 *self_, int argc, const TsnV *argv, TsnV nt) {
  (void)self_; double tv;
  if (argc == 0) tv = tsn2_now_ms();
  else if (argc == 1) {
    TsnV v = argv[0];
    if (tsn2_isobj(v) && tsn2_o(v)->hc->kind == TSN2_K_DATE) tv = ((TsnDate2 *)tsn2_o(v))->t;
    else {
      TsnV pv = tsn2_toprim(v, 0);
      tv = tsn2_isstr(pv) ? tsn2_date_parse_str(tsn2_s(pv)) : tsn2_timeclip(tsn2_tonum(pv));
    }
  } else tv = tsn2_local_to_time(tsn2_date_fromparts(argc, argv));
  return tsn2_date_new(tv, tsn2_proto_from_ctor(nt, tsn2_date_proto));
}
TSN2_NATIVE(tsn2_date_call) { TSN2_UNUSED; return tsn2_unsup("Date() called as a function (the current time as a string)"); }
TSN2_NATIVE(tsn2_date_now) { TSN2_UNUSED; return tsn2_num(tsn2_now_ms()); }
TSN2_NATIVE(tsn2_date_parse) { TSN2_UNUSED; return tsn2_num(tsn2_date_parse_str(tsn2_tostr_s(TSN2_ARG(0)))); }
TSN2_NATIVE(tsn2_date_utc) { TSN2_UNUSED; return tsn2_num(tsn2_timeclip(tsn2_date_fromparts(argc, argv))); }

// ----- getters -----
// The broken-down fields of the last time values asked (V8 keeps them in the JSDate object): the getters of one date in a
// row (getFullYear, getMonth, getDate, getHours, ... as date libraries call them) convert to local time and split the day
// once. Keyed by the time value (valid: an integer) and local / UTC; the zone is fixed at first use, so entries stay true.
typedef struct { double tv; int64_t day; double y; int32_t ms; int8_t m, d, tag; } TsnDtf2;   // tag: 0 empty, 1 UTC, 2 local
TSN2_VAR TsnDtf2 tsn2_dtf[16];
TSN2_FN __attribute__((noinline)) TsnDtf2 *tsn2_dtf_fill(TsnDtf2 *e, double tv, bool local) {
  double l = local ? tsn2_to_local(tv) : tv;
  int64_t day = tsn2_fdiv(l, 86400000);
  double y; int m, d; tsn2_civil((double)day, &y, &m, &d);
  e->tv = tv; e->day = day; e->y = y; e->ms = (int32_t)((int64_t)l - day * 86400000); e->m = (int8_t)m; e->d = (int8_t)d; e->tag = local ? 2 : 1;
  return e;
}
static inline TsnDtf2 *tsn2_dtf_get(double tv, bool local) {
  uint64_t b; memcpy(&b, &tv, 8);
  TsnDtf2 *e = &tsn2_dtf[((uint32_t)(b ^ b >> 23 ^ b >> 41) * 2 + local) & 15];
  if (__builtin_expect(e->tv == tv && e->tag == (local ? 2 : 1), 1)) return e;
  return tsn2_dtf_fill(e, tv, local);
}
// field: 0 year, 1 month, 2 date, 3 weekday, 4 hours, 5 minutes, 6 seconds, 7 ms; tv is valid
TSN2_FN double tsn2_date_field(double tv, int field, bool local) {
  TsnDtf2 *e = tsn2_dtf_get(tv, local && field != 7);   // (milliseconds: of the UTC time, as V8)
  int64_t day = e->day; int ms = e->ms;   // within the day
  switch (field) {
    case 0: return e->y;
    case 1: return e->m;
    case 2: return e->d;
    case 3: return tsn2_weekday((double)day);
    case 4: return ms / 3600000;
    case 5: return ms / 60000 % 60;
    case 6: return ms / 1000 % 60;
    default: return ms % 1000;
  }
}
#define TSN2_DATE_GET(nm, field, local) \
  TSN2_NATIVE(tsn2_datep_##nm) { TSN2_UNUSED; TsnDate2 *d_ = tsn2_this_date(t); if (!d_) return TSN2_UNDEF; double tv = d_->t; return tsn2_num(tv != tv ? NAN : tsn2_date_field(tv, field, local)); }
TSN2_DATE_GET(getFullYear, 0, true) TSN2_DATE_GET(getMonth, 1, true) TSN2_DATE_GET(getDate, 2, true) TSN2_DATE_GET(getDay, 3, true)
TSN2_DATE_GET(getHours, 4, true) TSN2_DATE_GET(getMinutes, 5, true) TSN2_DATE_GET(getSeconds, 6, true) TSN2_DATE_GET(getMilliseconds, 7, true)
TSN2_DATE_GET(getUTCFullYear, 0, false) TSN2_DATE_GET(getUTCMonth, 1, false) TSN2_DATE_GET(getUTCDate, 2, false) TSN2_DATE_GET(getUTCDay, 3, false)
TSN2_DATE_GET(getUTCHours, 4, false) TSN2_DATE_GET(getUTCMinutes, 5, false) TSN2_DATE_GET(getUTCSeconds, 6, false) TSN2_DATE_GET(getUTCMilliseconds, 7, false)
#undef TSN2_DATE_GET
TSN2_NATIVE(tsn2_datep_getTime) { TSN2_UNUSED; TsnDate2 *d_ = tsn2_this_date(t); if (!d_) return TSN2_UNDEF; return tsn2_num(d_->t); }
TSN2_NATIVE(tsn2_datep_getYear) { TSN2_UNUSED; TsnDate2 *d_ = tsn2_this_date(t); if (!d_) return TSN2_UNDEF; double tv = d_->t; return tsn2_num(tv != tv ? NAN : tsn2_date_field(tv, 0, true) - 1900); }
// minutes UTC is ahead of local time (-480 for UTC+8); a non-whole-minute historical offset keeps the integer part (V8)
TSN2_NATIVE(tsn2_datep_getTimezoneOffset) { TSN2_UNUSED; TsnDate2 *d_ = tsn2_this_date(t); if (!d_) return TSN2_UNDEF; double tv = d_->t; return tsn2_num(tv != tv ? NAN : trunc(-tsn2_offset_at(tv) / 60000) + 0.0); }

// ----- setters -----
TSN2_NATIVE(tsn2_datep_setTime) { TSN2_UNUSED; TsnDate2 *d = tsn2_this_date(t); if (!d) return TSN2_UNDEF; d->t = tsn2_timeclip(tsn2_tonum(TSN2_ARG(0))); return tsn2_num(d->t); }
// the setters of the time within the day. which: the first field set (0 hours, 1 minutes, 2 seconds, 3 ms); the arguments given set
// that field and the following ones (at least one: a missing argument is undefined, i.e. NaN)
TSN2_FN TsnV tsn2_date_setclock(TsnV t, bool local, int which, int argc, const TsnV *argv) {
  TsnDate2 *d = tsn2_this_date(t); if (!d) return TSN2_UNDEF; double tv = d->t;
  int maxn = 4 - which, count = argc < 1 ? 1 : argc > maxn ? maxn : argc;
  double v[4];
  for (int i = 0; i < count; i++) v[i] = tsn2_tonum(TSN2_ARG(i));
  if (tv != tv) return tsn2_num(NAN);
  TsnDtf2 *e = tsn2_dtf_get(tv, local);
  double day = (double)e->day; int ms = e->ms;
  double f[4] = { ms / 3600000, ms / 60000 % 60, ms / 1000 % 60, ms % 1000 };
  for (int i = 0; i < count; i++) f[which + i] = v[i];
  double r = tsn2_makedate(day, tsn2_maketime(f[0], f[1], f[2], f[3]));
  d->t = local ? tsn2_local_to_time(r) : tsn2_timeclip(r);
  return tsn2_num(d->t);
}
// the setters of the date. which: 0 year, 1 month, 2 day. Only the year setters revive an invalid date (as +0 with the year set).
TSN2_FN TsnV tsn2_date_setday(TsnV t, bool local, int which, int argc, const TsnV *argv) {
  TsnDate2 *d = tsn2_this_date(t); if (!d) return TSN2_UNDEF; double tv = d->t;
  int maxn = 3 - which, count = argc < 1 ? 1 : argc > maxn ? maxn : argc;
  double v[3];
  for (int i = 0; i < count; i++) v[i] = tsn2_tonum(TSN2_ARG(i));
  double f[3], in_day = 0;
  if (tv != tv) { if (which != 0) return tsn2_num(NAN); f[0] = 1970; f[1] = 0; f[2] = 1; }   // (day 0)
  else { TsnDtf2 *e = tsn2_dtf_get(tv, local); in_day = e->ms; f[0] = e->y; f[1] = e->m; f[2] = e->d; }
  for (int i = 0; i < count; i++) f[which + i] = v[i];
  double r = tsn2_makedate(tsn2_makeday(f[0], f[1], f[2]), in_day);
  d->t = local ? tsn2_local_to_time(r) : tsn2_timeclip(r);
  return tsn2_num(d->t);
}
#define TSN2_DATE_SETC(nm, local, which) TSN2_NATIVE(tsn2_datep_##nm) { (void)self_; return tsn2_date_setclock(t, local, which, argc, argv); }
#define TSN2_DATE_SETD(nm, local, which) TSN2_NATIVE(tsn2_datep_##nm) { (void)self_; return tsn2_date_setday(t, local, which, argc, argv); }
TSN2_DATE_SETC(setHours, true, 0) TSN2_DATE_SETC(setMinutes, true, 1) TSN2_DATE_SETC(setSeconds, true, 2) TSN2_DATE_SETC(setMilliseconds, true, 3)
TSN2_DATE_SETC(setUTCHours, false, 0) TSN2_DATE_SETC(setUTCMinutes, false, 1) TSN2_DATE_SETC(setUTCSeconds, false, 2) TSN2_DATE_SETC(setUTCMilliseconds, false, 3)
TSN2_DATE_SETD(setFullYear, true, 0) TSN2_DATE_SETD(setMonth, true, 1) TSN2_DATE_SETD(setDate, true, 2)
TSN2_DATE_SETD(setUTCFullYear, false, 0) TSN2_DATE_SETD(setUTCMonth, false, 1) TSN2_DATE_SETD(setUTCDate, false, 2)
#undef TSN2_DATE_SETC
#undef TSN2_DATE_SETD
// Annex B setYear: years 0..99 are 1900..1999; NaN makes the date invalid
TSN2_NATIVE(tsn2_datep_setYear) {
  TSN2_UNUSED; TsnDate2 *d = tsn2_this_date(t); if (!d) return TSN2_UNDEF; double tv = d->t, y = tsn2_tonum(TSN2_ARG(0));
  if (y != y) { d->t = NAN; return tsn2_num(NAN); }
  double yi = tsn2_dt_toint(y), yyyy = yi >= 0 && yi <= 99 ? 1900 + yi : y;
  double l = tv != tv ? 0 : tsn2_to_local(tv), day = floor(l / TSN2_MS_DAY), in_day = l - day * TSN2_MS_DAY;
  double cy; int m, dd; tsn2_civil(day, &cy, &m, &dd);
  d->t = tsn2_local_to_time(tsn2_makedate(tsn2_makeday(yyyy, m, dd), in_day));
  return tsn2_num(d->t);
}

// ----- to string -----
// "2026-12-03T12:29:00.000Z"; years outside 0..9999 have six digits and a sign
TSN2_NATIVE(tsn2_datep_toISOString) {
  TSN2_UNUSED; TsnDate2 *d_ = tsn2_this_date(t); if (!d_) return TSN2_UNDEF; double tv = d_->t;
  if (tv != tv) { tsn2_throw_range("Invalid time value"); return TSN2_UNDEF; }
  char b[64]; tsn2_iso_text(b, tv); return tsn2_date_str(b);
}
// toJSON (generic): ToPrimitive(number); a non-finite number is null; otherwise this.toISOString()
TSN2_NATIVE(tsn2_datep_toJSON) {
  TSN2_UNUSED;
  if (tsn2_nullish(t)) { tsn2_throw_type_r("%s", "Date.prototype.toJSON called on null or undefined"); return TSN2_UNDEF; }
  TsnV pv = tsn2_toprim(t, 1); if (tsn2_pend) return TSN2_UNDEF;
  if (tsn2_isnum(pv) && !isfinite(tsn2_d(pv))) return TSN2_NULL;
  TsnV f = tsn2_getc(t, "toISOString");
  if (tsn2_pend) return TSN2_UNDEF;
  if (!tsn2_iscallable(f)) { tsn2_throw_type_r("%s", "toISOString is not a function"); return TSN2_UNDEF; }
  return tsn2_call(f, t, 0, NULL);
}
// "Thu, 03 Dec 2026 12:29:00 GMT" (toGMTString is the same function)
TSN2_NATIVE(tsn2_datep_toUTCString) {
  TSN2_UNUSED; TsnDate2 *d_ = tsn2_this_date(t); if (!d_) return TSN2_UNDEF; double tv = d_->t;
  if (tv != tv) return tsn2_cs("Invalid Date");
  double days = floor(tv / TSN2_MS_DAY), y; int m, d; tsn2_civil(days, &y, &m, &d);
  char b[64]; int n = sprintf(b, "%s, %02d %s ", tsn2_day_names[tsn2_weekday(days)], d, tsn2_month_names[m]);
  n += tsn2_year_text(b + n, y); b[n++] = ' ';
  n += tsn2_clock_text(b + n, tv - days * TSN2_MS_DAY);
  strcpy(b + n, " GMT");
  return tsn2_date_str(b);
}
// "Thu Dec 03 2026 20:29:00 GMT+0800 (China Standard Time)"
TSN2_NATIVE(tsn2_datep_toString) {
  TSN2_UNUSED; TsnDate2 *d_ = tsn2_this_date(t); if (!d_) return TSN2_UNDEF; double tv = d_->t;
  if (tv != tv) return tsn2_cs("Invalid Date");
  double off = tsn2_offset_at(tv), l = tv + off, days = floor(l / TSN2_MS_DAY);
  char b[400]; int n = tsn2_date_text(b, days); b[n++] = ' ';
  n += tsn2_clock_text(b + n, l - days * TSN2_MS_DAY); b[n++] = ' ';
  tsn2_zone_text(b + n, sizeof b - (size_t)n, tv, off);
  return tsn2_date_str(b);
}
TSN2_NATIVE(tsn2_datep_toDateString) {
  TSN2_UNUSED; TsnDate2 *d_ = tsn2_this_date(t); if (!d_) return TSN2_UNDEF; double tv = d_->t;
  if (tv != tv) return tsn2_cs("Invalid Date");
  char b[64]; tsn2_date_text(b, floor(tsn2_to_local(tv) / TSN2_MS_DAY)); return tsn2_date_str(b);
}
TSN2_NATIVE(tsn2_datep_toTimeString) {
  TSN2_UNUSED; TsnDate2 *d_ = tsn2_this_date(t); if (!d_) return TSN2_UNDEF; double tv = d_->t;
  if (tv != tv) return tsn2_cs("Invalid Date");
  double off = tsn2_offset_at(tv), l = tv + off;
  char b[400]; int n = tsn2_clock_text(b, l - floor(l / TSN2_MS_DAY) * TSN2_MS_DAY); b[n++] = ' ';
  tsn2_zone_text(b + n, sizeof b - (size_t)n, tv, off);
  return tsn2_date_str(b);
}
// ---- a named time zone (Intl.DateTimeFormat's / toLocale*String's timeZone option, lib/node/internal/datefmt.ts) ----
// v1's natives (rt/tsn_time.h): a zone is its index in the verified table (rt/tsn_tznames.h), -1 the local zone. Names
// are case-insensitive; an ICU name (Asia/Calcutta) also finds its zoneinfo entry (Asia/Kolkata, rt/tsn_tzids.h).
// Offsets of another zone: TZ is switched to it around the C library call (the local zone's cached offsets do not
// change: tsn2_offset_at only caches the local zone's answers).
TSN2_FN TsnV __tsn2_dtf_find(TsnV name) {
  char *b = tsn2_str_cstr(tsn2_s(name)); double r = -2;
  for (size_t i = 0; i < sizeof tsn_tznames / sizeof tsn_tznames[0] && r < 0; i++) if (strcasecmp(b, tsn_tznames[i].id) == 0) r = (double)i;
  for (size_t j = 0; j < sizeof tsn_tzids / sizeof tsn_tzids[0] && r < 0; j++)
    if (strcasecmp(b, tsn_tzids[j].node) == 0)
      for (size_t i = 0; i < sizeof tsn_tznames / sizeof tsn_tznames[0]; i++) if (strcmp(tsn_tzids[j].id, tsn_tznames[i].id) == 0) { r = (double)i; break; }
  free(b);
  return tsn2_num(r);
}
TSN2_FN const TsnTzName *tsn2_dtf_entry(double zone) { if (zone < 0) { tsn2_tz_check(); return tsn2_tz_state == 1 ? tsn2_tz_entry : NULL; } return &tsn_tznames[(size_t)zone]; }
TSN2_FN char *tsn2_dtf_enter(double zone) {
  if (zone < 0) { tsn2_tz_check(); return NULL; }
  tsn2_tz_resolve();   // the local zone is decided before TZ changes
  const char *old = getenv("TZ"); char *saved = strdup(old ? old : "\x01");   // \x01: TZ was unset
  setenv("TZ", tsn_tznames[(size_t)zone].id, 1); tzset();
  return saved;
}
TSN2_FN void tsn2_dtf_leave(char *saved) {
  if (!saved) return;
  if (strcmp(saved, "\x01")) setenv("TZ", saved, 1); else unsetenv("TZ");
  free(saved); tzset();
}
// seconds zone is ahead of UTC at an instant (seconds), and whether that is daylight saving time (tsn2_tz_isdst's rule)
TSN2_FN TsnV __tsn2_dtf_offset_in(TsnV zone, TsnV sec) {
  char *sv = tsn2_dtf_enter(tsn2_tonum(zone)); time_t t = (time_t)tsn2_tonum(sec); struct tm tm;
  double r = localtime_r(&t, &tm) ? (double)tm.tm_gmtoff : 0;
  tsn2_dtf_leave(sv); return tsn2_num(r);
}
TSN2_FN TsnV __tsn2_dtf_isdst_in(TsnV zone, TsnV sec) {
  char *sv = tsn2_dtf_enter(tsn2_tonum(zone));
  bool r = tsn2_isdst_at((time_t)tsn2_tonum(sec));
  tsn2_dtf_leave(sv); return r ? TSN2_TRUE : TSN2_FALSE;
}
// [ICU zone id, standard long name, DST long name, standard short name, DST short name]; [] for an unknown local zone
TSN2_FN TsnV __tsn2_dtf_info(TsnV zone) {
  const TsnTzName *e = tsn2_dtf_entry(tsn2_tonum(zone));
  if (!e) return tsn2_new_arr(0, NULL);
  const char *id = e->id; size_t lo = 0, hi = sizeof tsn_tzids / sizeof tsn_tzids[0];
  while (lo < hi) { size_t mid = (lo + hi) / 2; int c = strcmp(e->id, tsn_tzids[mid].id); if (c == 0) { id = tsn_tzids[mid].node; break; } if (c < 0) hi = mid; else lo = mid + 1; }
  const char *v[5] = { id, e->istd, e->idst, e->istd_short, e->idst_short };
  TsnV a[5];
  for (int i = 0; i < 5; i++) a[i] = TSN2_UNDEF;
  TSN2_TMP_ROOTS(a, 5);
  for (int i = 0; i < 5; i++) a[i] = tsn2_sv(tsn2_str_utf8(v[i], strlen(v[i])));
  return tsn2_new_arr(5, a);
}
// the instant (seconds) from which the zone's Intl names are verified (1e300: never)
TSN2_FN TsnV __tsn2_dtf_name_from_in(TsnV zone) { const TsnTzName *e = tsn2_dtf_entry(tsn2_tonum(zone)); return tsn2_num(e ? e->ifrom : 1e300); }

// toLocale*String: only the en-US default format (no locales / options, default language en-US)
TSN2_FN void tsn2_date_locale_check(const char *what, int argc, const TsnV *argv) {
  char m[200];
  for (int i = 0; i < argc; i++) if (argv[i] != TSN2_UNDEF) { snprintf(m, sizeof m, "Date.prototype.%s with locales or options", what); tsn2_unsup(m); }
  if (!tsn2_locale_en_us()) { snprintf(m, sizeof m, "Date.prototype.%s in a default language other than en-US (LC_ALL / LC_MESSAGES / LANG)", what); tsn2_unsup(m); }
}
// "12/3/2026, 8:29:00 PM"
TSN2_NATIVE(tsn2_datep_toLocaleString) {
  (void)self_; TsnDate2 *d_ = tsn2_this_date(t); if (!d_) return TSN2_UNDEF; double tv = d_->t;
  tsn2_date_locale_check("toLocaleString", argc, argv);
  if (tv != tv) return tsn2_cs("Invalid Date");
  double l = tsn2_to_local(tv), days = floor(l / TSN2_MS_DAY);
  char b[96]; int n = tsn2_locale_date_text(b, days); b[n++] = ','; b[n++] = ' ';
  tsn2_locale_time_text(b + n, l - days * TSN2_MS_DAY);
  return tsn2_date_str(b);
}
TSN2_NATIVE(tsn2_datep_toLocaleDateString) {
  (void)self_; TsnDate2 *d_ = tsn2_this_date(t); if (!d_) return TSN2_UNDEF; double tv = d_->t;
  tsn2_date_locale_check("toLocaleDateString", argc, argv);
  if (tv != tv) return tsn2_cs("Invalid Date");
  char b[64]; tsn2_locale_date_text(b, floor(tsn2_to_local(tv) / TSN2_MS_DAY)); return tsn2_date_str(b);
}
TSN2_NATIVE(tsn2_datep_toLocaleTimeString) {
  (void)self_; TsnDate2 *d_ = tsn2_this_date(t); if (!d_) return TSN2_UNDEF; double tv = d_->t;
  tsn2_date_locale_check("toLocaleTimeString", argc, argv);
  if (tv != tv) return tsn2_cs("Invalid Date");
  double l = tsn2_to_local(tv);
  char b[64]; tsn2_locale_time_text(b, l - floor(l / TSN2_MS_DAY) * TSN2_MS_DAY); return tsn2_date_str(b);
}

// console.log / util.inspect of a Date: toISOString(), or "Invalid Date"
TSN2_FN void tsn2_date_inspect(TsnSB2 *out, TsnObj2 *o) {
  double tv = ((TsnDate2 *)o)->t;
  if (tv != tv) { tsn2_sb_cs(out, "Invalid Date"); return; }
  char b[64]; tsn2_iso_text(b, tv); tsn2_sb_cs(out, b);
}

TSN2_FN TSN2_RCOLD void tsn2_date_init(void) {
  TsnObj2 *p = tsn2_date_proto = tsn2_new_plain(32);
  tsn2_date_root = tsn2_hc_newroot(1, TSN2_K_DATE, p);
#define TSN2_DATE_M(nm) (tsn2_defn)(p, #nm, tsn2_datep_##nm)
  TSN2_DATE_M(toString); TSN2_DATE_M(toDateString); TSN2_DATE_M(toTimeString); TSN2_DATE_M(toISOString); TSN2_DATE_M(toUTCString);
  TSN2_DATE_M(getDate); TSN2_DATE_M(setDate); TSN2_DATE_M(getDay); TSN2_DATE_M(getFullYear); TSN2_DATE_M(setFullYear);
  TSN2_DATE_M(getHours); TSN2_DATE_M(setHours); TSN2_DATE_M(getMilliseconds); TSN2_DATE_M(setMilliseconds);
  TSN2_DATE_M(getMinutes); TSN2_DATE_M(setMinutes); TSN2_DATE_M(getMonth); TSN2_DATE_M(setMonth);
  TSN2_DATE_M(getSeconds); TSN2_DATE_M(setSeconds); TSN2_DATE_M(getTime); TSN2_DATE_M(setTime); TSN2_DATE_M(getTimezoneOffset);
  TSN2_DATE_M(getUTCDate); TSN2_DATE_M(setUTCDate); TSN2_DATE_M(getUTCDay); TSN2_DATE_M(getUTCFullYear); TSN2_DATE_M(setUTCFullYear);
  TSN2_DATE_M(getUTCHours); TSN2_DATE_M(setUTCHours); TSN2_DATE_M(getUTCMilliseconds); TSN2_DATE_M(setUTCMilliseconds);
  TSN2_DATE_M(getUTCMinutes); TSN2_DATE_M(setUTCMinutes); TSN2_DATE_M(getUTCMonth); TSN2_DATE_M(setUTCMonth);
  TSN2_DATE_M(getUTCSeconds); TSN2_DATE_M(setUTCSeconds);
  tsn2_defv(p, "valueOf", tsn2_closure(tsn2_datep_getTime, "valueOf", 0, NULL), TSN2_A_NOENUM);
  TSN2_DATE_M(getYear); TSN2_DATE_M(setYear);
  TSN2_DATE_M(toJSON); TSN2_DATE_M(toLocaleString); TSN2_DATE_M(toLocaleDateString); TSN2_DATE_M(toLocaleTimeString);
#undef TSN2_DATE_M
  tsn2_defv(p, "toGMTString", tsn2_getc(tsn2_ov(p), "toUTCString"), TSN2_A_NOENUM);   // the same function object (Annex B)
  TsnV c = tsn2_native_ctor("Date", tsn2_date_call, tsn2_date_construct);
  (tsn2_defn)(tsn2_o(c), "now", tsn2_date_now);
  (tsn2_defn)(tsn2_o(c), "parse", tsn2_date_parse);
  (tsn2_defn)(tsn2_o(c), "UTC", tsn2_date_utc);
  tsn2_defv(tsn2_o(c), "prototype", tsn2_ov(p), TSN2_A_NOENUM | TSN2_A_RO | TSN2_A_NOCONF);
  tsn2_defv(p, "constructor", c, TSN2_A_NOENUM);
  tsn2_defv(tsn2_global, "Date", c, TSN2_A_NOENUM);
}
TSN2_FN void tsn2_date_trace(void *p) { tsn2_visit_inline((TsnObj2 *)p, 1); }
TSN2_GC_KIND(TSN2_K_DATE, tsn2_date_trace)
#endif
