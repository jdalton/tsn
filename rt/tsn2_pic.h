// Which receivers the prototype-chain cache (tsn2_opt.h, tsn2p_getm) may hold; here the numbers of all object kinds are known.
#ifndef TSN2_PIC_H
#define TSN2_PIC_H
// k (no index, no private name) is a property of no object of class h that does not have it as a key: tsn2_get_slow goes
// straight to the prototype
TSN2_FN bool tsn2p_chain_only(const TsnHC2 *h, const TsnStr2 *k) {
  if (h->oflags & TSN2_HC_DICT) return false;   // a dictionary's keys change in place: no cache holds its class (tsn2_dict.h)
  switch (h->kind) {
  case TSN2_K_PLAIN: return true;
  case TSN2_K_ARRAY: return k != tsn2_k_length;
  case TSN2_K_FUNC: return k != tsn2_k_prototype && k != tsn2_k_name && k != tsn2_k_length && k != tsn2_k_arguments && k != tsn2_k_caller;
  case TSN2_K_MAP: case TSN2_K_SET: { static TsnStr2 *size; if (!size) size = tsn2_iname("size"); return k != size; }   // tsn2_kind_get (tsn2_err.h)
  case TSN2_K_ERROR: return k != tsn2_k_stack;
  case TSN2_K_BYTES: case TSN2_K_COLLITER: case TSN2_K_DATE: case TSN2_K_WEAKMAP: case TSN2_K_WEAKSET: case TSN2_K_PROMISE: case 14 /* TSN2_K_REGEXP */:
  case 0x47 /* TSN2_K_GEN */: case 0x48 /* TSN2_K_AGEN */: case 0x49 /* TSN2_K_ARRITER */: case 0x51 /* TSN2_K_ITERHELPER */: return true;
  default: return false;
  }
}
#endif
