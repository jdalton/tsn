#ifdef TSN2_CTR
// Entry contracts, step 1 prototype (src/predict_contract.rs, lir_contract.rs; docs/design-v2-ir.md §11): a method's
// `this` has keys ks[0..nk) at inline slots 0..nk-1 (own writable data properties, a plain object, slot nk-1 stays inline
// whatever keys come later) and its prototype chain gives method ms[j] the function whose generic entry is es[j]. The
// check caches the hidden class that passed (with the prototype epoch: a prototype change re-validates). on: a failure is
// a TypeError; count (TSN_V2_CONTRACT=count): the body does not rely on it, the checks are counted (printed at exit).
TSN2_VAR uint64_t tsn2_ctr_cnt[3];   // runs (count mode), validations, failures
TSN2_VAR bool tsn2_ctr_reg;
TSN2_FN void tsn2_ctr_dump(void) {
  fprintf(stderr, "contract: %llu runs, %llu validations, %llu failures; on checked objects: %llu delete, %llu setPrototypeOf, %llu integrity, %llu defineProperty\n", (unsigned long long)tsn2_ctr_cnt[0], (unsigned long long)tsn2_ctr_cnt[1], (unsigned long long)tsn2_ctr_cnt[2],
          (unsigned long long)tsn2_ctr_ev[0], (unsigned long long)tsn2_ctr_ev[1], (unsigned long long)tsn2_ctr_ev[2], (unsigned long long)tsn2_ctr_ev[3]);
}
// One check's constant part (a static in the checking function): wr[i] is 'w' / 'r' for a key the body writes / only
// reads, 'c' for a private name whose value is the next of the check's pv[], 'u' for some private name (ks[i] NULL).
typedef struct { const char *name; uint32_t on, nk, nm; const char *wr; const char *const *ks; const char *const *ms; const TsnCode2 *es; } TsnCtr2;
typedef struct { TsnHC2 *hc; uint64_t ep; } TsnCtrC2;   // the hidden class that passed, at prototype epoch ep
TSN2_FN const char *tsn2_ctr_why(TsnV t, const TsnCtr2 *d, const TsnV *pv) {
  uint32_t nk = d->nk, nm = d->nm;
  const char *wr = d->wr;
  const char *const *ks = d->ks, *const *ms = d->ms;
  const TsnCode2 *es = d->es;
  if (!tsn2_isobj(t)) return "this is not an object";
  TsnObj2 *o = tsn2_o(t);
  TsnHC2 *h = o->hc;
  // (a dictionary-mode object, tsn2_dict.h: checked like any other — its keys keep their positions, a deleted one is a
  // tombstone, which is not the field — but on every call: its class changes in place, so the callers below do not cache it)
  if (nk) {
    if (h->kind != TSN2_K_PLAIN) return "this is not a plain class instance";
    // (more than 63 keys: capacity 64 (the most, tsn2_inst_cap) and overflowed, slots 63.. out of line; else every slot
    // inline for good)
    if (h->nkeys < nk || (nk > 63 ? h->cap != 64 || h->nkeys <= 64 : nk >= h->cap)) return "this lacks the class's fields";
    for (uint32_t i = 0; i < nk; i++) {
      // ks[i] NULL: a private name, pv[i] (undefined: some private name); a private method's brand is read-only
      // (a key the method only reads may be read-only / non-configurable / non-enumerable: a frozen instance)
      uint8_t a = tsn2_hc_attr(h, i);
      bool ok = ks[i] ? h->keys[i] == tsn2_iname(ks[i]) && !(a & (TSN2_A_ACC | TSN2_A_WATCH)) && !(wr[i] == 'w' && (a & TSN2_A_RO))
                      : (wr[i] == 'u' ? tsn2_key_private(h->keys[i]) : h->keys[i] == tsn2_s(*pv++)) && !(tsn2_hc_attr(h, i) & TSN2_A_ACC);
      if (!ok) return "this does not have the class's field layout";
    }
  }
  for (uint32_t j = 0; j < nm; j++) {
    TsnStr2 *k = tsn2_iname(ms[j]);
    TsnObj2 *p = o;
    TsnV v = TSN2_UNDEF;
    for (int d = 0; p && d < 64; d++, p = p->hc->proto) {
      if (p->hc->kind != TSN2_K_PLAIN && p->hc->kind != TSN2_K_FUNC && p != o) return "a prototype of this is exotic";
      int i = tsn2_hc_find(p->hc, k);
      if (i >= 0) {
        if (tsn2_hc_attr(p->hc, (uint32_t)i) & TSN2_A_ACC) return "a method was replaced by an accessor";
        v = *tsn2_slot(p, (uint32_t)i);
        break;
      }
    }
    if (!tsn2_isobj(v) || tsn2_o(v)->hc->kind != TSN2_K_FUNC || ((TsnFn2 *)tsn2_o(v))->code != es[j]) return "a method of the class was replaced or overridden";
  }
  return NULL;
}
// a guarded clone's check (Contract on_fail Generic, w-v2ago): validates and caches like tsn2_ctr_slow, never throws
TSN2_FN __attribute__((noinline, cold)) bool tsn2_ctr_pass(TsnV t, TsnCtrC2 *c, const TsnCtr2 *d, const TsnV *pv) {
  tsn2_ctr_cnt[1]++;
  if (tsn2_ctr_why(t, d, pv)) { tsn2_ctr_cnt[2]++; return false; }
  if (tsn2_o(t)->hc->oflags & TSN2_HC_DICT) return true;
  c->hc = tsn2_o(t)->hc; c->ep = tsn2_proto_epoch; tsn2_ctr_mark(c->hc); return true;
}
TSN2_FN __attribute__((noinline, cold)) void tsn2_ctr_slow(TsnV t, TsnCtrC2 *c, const TsnCtr2 *d, const TsnV *pv) {
  const char *name = d->name;
  uint32_t on = d->on, nk = d->nk;
  if (!on && !tsn2_ctr_reg) { tsn2_ctr_reg = true; atexit(tsn2_ctr_dump); }
  tsn2_ctr_cnt[1]++;
  const char *why = tsn2_ctr_why(t, d, pv);
  if (!why && (tsn2_o(t)->hc->oflags & TSN2_HC_DICT)) return;
  if (!why) { c->hc = tsn2_o(t)->hc; c->ep = tsn2_proto_epoch; tsn2_ctr_mark(c->hc); return; }
  tsn2_ctr_cnt[2]++;
  if (!on) {
    if (getenv("TSN2_CTR_DEBUG")) {
      fprintf(stderr, "contract failed: %s: %s (want %u keys", name, why, nk);
      if (tsn2_isobj(t)) { TsnHC2 *h = tsn2_o(t)->hc; fprintf(stderr, "; has %u keys, cap %u, kind %u:", h->nkeys, h->cap, h->kind); for (uint32_t i = 0; i < h->nkeys && i < 12; i++) fprintf(stderr, " %.*s", (int)(h->keys[i]->len < 20 ? h->keys[i]->len : 20), h->keys[i]->kind == TSN2_S1 && h->keys[i]->pad != 2 ? (const char *)h->keys[i]->b : "#?"); }
      fprintf(stderr, ")\n");
    }
    return;
  }
  char m[256];
  snprintf(m, sizeof m, "%s: %s (the compiled class contract, TSN_V2_CONTRACT)", name, why);
  tsn2_throw_type("%s", m);
}
// Receiver contracts with a generic fallback (src/predict_rcon.rs, emit_c.rs rcon_entry): `t` has keys d->ks at inline
// slots 0..nk-1 that stay inline (as tsn2_ctr_why, no methods). Two hidden classes that passed and the last one that failed
// are cached; a failure is no error (the caller runs its generic body).
typedef struct { TsnHC2 *ok[2]; TsnHC2 *bad; uint64_t ep; } TsnRcon2;   // (ep: the prototype epoch the classes were checked at)
TSN2_FN __attribute__((noinline, cold)) bool tsn2_rcon_slow(TsnV t, TsnRcon2 *c, const TsnCtr2 *d, const TsnV *pv) {
  if (!tsn2_isobj(t)) return false;
  if (c->ep != tsn2_proto_epoch) { c->ok[0] = c->ok[1] = c->bad = NULL; c->ep = tsn2_proto_epoch; }
  TsnHC2 *h = tsn2_o(t)->hc;
  // A dictionary can change its slots in place (tsn2_dict.h). Neither a
  // match nor a miss is a property of the class pointer across calls.
  if (h->oflags & TSN2_HC_DICT) return tsn2_ctr_why(t, d, pv) == NULL;
  if (h == c->ok[0] || h == c->ok[1]) return true;
  if (h == c->bad) return false;
  if (tsn2_ctr_why(t, d, pv)) {
#ifdef TSN2_RCON_DEBUG
    // (measurement only, -DTSN2_RCON_DEBUG: each class that fails an entry, with the reason and the class's keys)
    fprintf(stderr, "rcon failed: %s: %s; has %u keys, kind %u:", d->name, tsn2_ctr_why(t, d, pv), h->nkeys, h->kind);
    for (uint32_t i = 0; i < h->nkeys && i < 24; i++) fprintf(stderr, " %.*s", (int)(h->keys[i]->len < 20 ? h->keys[i]->len : 20), h->keys[i]->kind == TSN2_S1 && h->keys[i]->pad != 2 ? (const char *)h->keys[i]->b : "#?");
    fputc('\n', stderr);
#endif
    c->bad = h; return false;
  }
  c->ok[1] = c->ok[0]; c->ok[0] = h; tsn2_ctr_mark(h); return true;
}
// The entry's test: 1 the receiver's class passed before, 0 it failed before, -1 not seen (this class, this prototype
// epoch): then tsn2_rcon_slow, and only there the entry reads the private names it passes (a class with 20 private
// fields would read 20 cells on every call otherwise: lru-cache)
static inline int tsn2_rcon_fast(TsnV t, const TsnRcon2 *c) {
  if (__builtin_expect(tsn2_isobj(t), 1) && __builtin_expect(c->ep == tsn2_proto_epoch, 1)) {
    TsnHC2 *h = tsn2_o(t)->hc;
    if (__builtin_expect(h == c->ok[0], 1) || h == c->ok[1]) return 1;
    if (h == c->bad) return 0;
  }
  return -1;
}
// (variadic: the private names are a compound literal, with commas)
#define TSN2_RCON_OK(t, c, d, ...) ({ int r_ = tsn2_rcon_fast((t), (c)); r_ < 0 ? tsn2_rcon_slow((t), (c), (d), __VA_ARGS__) : r_ != 0; })
// TSN_V2_RCON_COUNT: a function's specialized / generic runs, printed at exit
typedef struct TsnRconRep2 { const char *name; uint64_t *n; struct TsnRconRep2 *next; } TsnRconRep2;
TSN2_VAR TsnRconRep2 *tsn2_rcon_reps;
TSN2_FN void tsn2_rcon_dump(void) {
  for (TsnRconRep2 *r = tsn2_rcon_reps; r; r = r->next) fprintf(stderr, "rcon %s: %llu specialized, %llu generic\n", r->name, (unsigned long long)r->n[0], (unsigned long long)r->n[1]);
}
TSN2_FN void tsn2_rcon_report(const char *name, uint64_t *n) {
  if (!tsn2_rcon_reps) atexit(tsn2_rcon_dump);
  TsnRconRep2 *r = (TsnRconRep2 *)malloc(sizeof *r); r->name = name; r->n = n; r->next = tsn2_rcon_reps; tsn2_rcon_reps = r;
}
#endif
