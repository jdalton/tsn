// tsn2_site.h — where an error was raised, named by an inline cache (src/emit_c_site.rs; REPORT-v2pi §34). With TSN2_SITELOC (a
// split program) an operation that is a call with its inline cache as an argument records the place of an error itself (tsn2_at):
// a location handle is then also the address of a cache in section tsn2_pics, which the position tables map to a location
// (tsn2_srcpos.h tsn2_loc_find). Without it the check after the operation records the place, as for every other operation.
#ifndef TSN2_SITE_H
#define TSN2_SITE_H
typedef struct TsnLoc2 TsnLoc2;
TSN2_FN void tsn2_at(const TsnLoc2 *l);   // tsn2_exc.h
#ifdef TSN2_SITELOC
#ifdef __APPLE__
#define TSN2_PICSEC __attribute__((section("__DATA,tsn2_pics")))
#elif defined(__clang__)
#define TSN2_PICSEC __attribute__((section("tsn2_pics")))
#elif defined(__aarch64__) || defined(__arm__)
#define TSN2_PICSEC __attribute__((section("tsn2_pics,\"aw\",%nobits//")))
#else
#define TSN2_PICSEC __attribute__((section("tsn2_pics,\"aw\",@nobits#")))
#endif
#define TSN2_PTSITES(p) p,
#define TSN2_SITE_RET(l) goto xs_;
#define TSN2_SITE_AT(l)
TSN2_SEC_BOUNDS(char, tsn2_pics);
static inline bool tsn2_is_site(const void *p) { return (const char *)p >= __start_tsn2_pics && (const char *)p < __stop_tsn2_pics; }
#ifdef TSN2_PCLOC
#define TSN2_RAISED_AT(cp) do { } while (0)
#else
#define TSN2_RAISED_AT(cp) do { if (__builtin_expect(tsn2_pend, 0) && tsn2_is_site(cp)) tsn2_at((const TsnLoc2 *)(const void *)(cp)); } while (0)
#endif
#else
#define TSN2_PICSEC TSN2_ICSEC
#define TSN2_PTSITES(p)
#ifdef TSN2_PCLOC
#define TSN2_SITE_RET(l) goto xs_;
#define TSN2_SITE_AT(l)
#else
#define TSN2_SITE_RET(l) xl_ = l; goto xr_;
#define TSN2_SITE_AT(l) tsn2_at(l);
#endif
#define TSN2_RAISED_AT(cp) do { } while (0)
#endif

// PC->loc table (rt/tsn2_pcloc.h; docs/REPORT-v2size.md §15): in split builds with TSN2_PCLOC, runtime errors and
// Error constructors resolve their source location from the return address (pc - 1 - bias), removing ~540k TSN2_LOC
// materializations from exception checks, Construct sites, and TyChk sites. Single-file / non-PCLOC builds are unchanged.
#ifdef TSN2_PCLOC
#define TSN2_CHK_RET(l) goto xs_;
#define TSN2_CHK_AT(l)
#define TSN2_NEW_SITE(l, expr) (expr)
#define TSN2_EXIT_DECL
#define TSN2_EXIT_LABEL xs_: return TSN2_UNDEF;
#define TSN2_PCLOC_ARG(l) NULL
#else
#define TSN2_CHK_RET(l) xl_ = (l); goto xr_;
#define TSN2_CHK_AT(l) tsn2_at(l);
#define TSN2_NEW_SITE(l, expr) ({ const TsnLoc2 *nl_ = tsn2_new_loc; tsn2_new_loc = (l); TsnV nr_ = (expr); tsn2_new_loc = nl_; nr_; })
#define TSN2_EXIT_DECL const TsnLoc2 *xl_;
#define TSN2_EXIT_LABEL xr_: tsn2_at(xl_); xs_: return TSN2_UNDEF;
#define TSN2_PCLOC_ARG(l) (l)
#endif
#endif
