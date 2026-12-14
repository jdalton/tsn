// tsn2_entry.h — the shared [[Call]] entries (src/emit_c_entry.rs): the e_<id> of a function no loop runs is
// `return tsn2_e<n>(self, this_, argc, argv, f_<id>)`; tsn2_e<n> unpacks n arguments (a missing one is undefined, extra ones
// are dropped) and jumps to the direct entry f, whose signature is (env, this, new.target, a0 .. a<n-1>), all TsnV.
// One copy each in the runtime unit (106 k per-function entries were 6.45 MB of .text in a large Node.js daemon).
#ifndef TSN2_ENTRY_H
#define TSN2_ENTRY_H
#define TSN2_EA(i) (argc > (i) ? argv[i] : TSN2_UNDEF)
#define TSN2_EENV (self ? self->env : NULL)
TSN2_FN TsnV tsn2_e0(TsnFn2 *self, TsnV this_, int argc, const TsnV *argv, void *f) {
  (void)argc; (void)argv; return ((TsnV (*)(TsnV *, TsnV, TsnV))f)(TSN2_EENV, this_, TSN2_UNDEF);
}
TSN2_FN TsnV tsn2_e1(TsnFn2 *self, TsnV this_, int argc, const TsnV *argv, void *f) {
  return ((TsnV (*)(TsnV *, TsnV, TsnV, TsnV))f)(TSN2_EENV, this_, TSN2_UNDEF, TSN2_EA(0));
}
TSN2_FN __attribute__((noinline)) TsnV tsn2_e2(TsnFn2 *self, TsnV this_, int argc, const TsnV *argv, void *f) {
  return ((TsnV (*)(TsnV *, TsnV, TsnV, TsnV, TsnV))f)(TSN2_EENV, this_, TSN2_UNDEF, TSN2_EA(0), TSN2_EA(1));
}
TSN2_FN __attribute__((noinline)) TsnV tsn2_e3(TsnFn2 *self, TsnV this_, int argc, const TsnV *argv, void *f) {
  return ((TsnV (*)(TsnV *, TsnV, TsnV, TsnV, TsnV, TsnV))f)(TSN2_EENV, this_, TSN2_UNDEF, TSN2_EA(0), TSN2_EA(1), TSN2_EA(2));
}
TSN2_FN __attribute__((noinline)) TsnV tsn2_e4(TsnFn2 *self, TsnV this_, int argc, const TsnV *argv, void *f) {
  return ((TsnV (*)(TsnV *, TsnV, TsnV, TsnV, TsnV, TsnV, TsnV))f)(TSN2_EENV, this_, TSN2_UNDEF, TSN2_EA(0), TSN2_EA(1), TSN2_EA(2), TSN2_EA(3));
}
TSN2_FN __attribute__((noinline)) TsnV tsn2_e5(TsnFn2 *self, TsnV this_, int argc, const TsnV *argv, void *f) {
  return ((TsnV (*)(TsnV *, TsnV, TsnV, TsnV, TsnV, TsnV, TsnV, TsnV))f)(TSN2_EENV, this_, TSN2_UNDEF, TSN2_EA(0), TSN2_EA(1), TSN2_EA(2), TSN2_EA(3), TSN2_EA(4));
}
TSN2_FN __attribute__((noinline)) TsnV tsn2_e6(TsnFn2 *self, TsnV this_, int argc, const TsnV *argv, void *f) {
  return ((TsnV (*)(TsnV *, TsnV, TsnV, TsnV, TsnV, TsnV, TsnV, TsnV, TsnV))f)(TSN2_EENV, this_, TSN2_UNDEF, TSN2_EA(0), TSN2_EA(1), TSN2_EA(2), TSN2_EA(3), TSN2_EA(4), TSN2_EA(5));
}
// shared [[Call]] body for class constructors invoked without `new` (keeps each class's unique e_<id> address for toString)
TSN2_FN __attribute__((cold, noinline)) TsnV tsn2_e_class(TsnFn2 *self) {
  tsn2_throw_type_r("Class constructor %s cannot be invoked without 'new'", self->name);
  return TSN2_UNDEF;
}
#undef TSN2_EA
#undef TSN2_EENV
#endif
