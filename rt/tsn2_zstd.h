// tsn2_zstd.h — the zstd streams of node:zlib (Node's ZstdCompressContext / ZstdDecompressContext) over the system libzstd,
// loaded with dlopen on first use. Included by tsn2_zlib.h after its contexts (the state is in TsnZ2: br is the zstd context).
#ifndef TSN2_ZSTD_H
#define TSN2_ZSTD_H
typedef struct { const void *src; size_t size, pos; } TsnZsIn;
typedef struct { void *dst; size_t size, pos; } TsnZsOut;
TSN2_VAR struct {
  int tried; void *h;
  void *(*createCCtx)(void); size_t (*freeCCtx)(void *); size_t (*CCtx_setParameter)(void *, int, int); size_t (*CCtx_reset)(void *, int);
  size_t (*CCtx_setPledgedSrcSize)(void *, unsigned long long); size_t (*compressStream2)(void *, TsnZsOut *, TsnZsIn *, int);
  void *(*createDCtx)(void); size_t (*freeDCtx)(void *); size_t (*DCtx_setParameter)(void *, int, int); size_t (*DCtx_reset)(void *, int);
  size_t (*decompressStream)(void *, TsnZsOut *, TsnZsIn *);
  unsigned (*isError)(size_t); int (*getErrorCode)(size_t); const char *(*getErrorString)(int);
} tsn2_zs;
TSN2_FN bool tsn2_zstd_load(void) {
  if (!tsn2_zs.tried) {
    tsn2_zs.tried = 1;
#ifdef __APPLE__
    static const char *const paths[] = { "libzstd.1.dylib", "/opt/homebrew/lib/libzstd.1.dylib", "/opt/homebrew/lib/libzstd.dylib", "/usr/local/lib/libzstd.dylib" };
    void *h = NULL;
    for (size_t i = 0; i < sizeof paths / sizeof paths[0] && !h; i++) h = dlopen(paths[i], RTLD_NOW | RTLD_LOCAL);
    bool ok = h != NULL;
#else
    void *h = dlopen("libzstd.so.1", RTLD_NOW | RTLD_LOCAL); bool ok = h != NULL;
#endif
#define TSN2_ZSYM(f) if (h && !(*(void **)(&tsn2_zs.f) = dlsym(h, "ZSTD_" #f))) ok = false
    TSN2_ZSYM(createCCtx); TSN2_ZSYM(freeCCtx); TSN2_ZSYM(CCtx_setParameter); TSN2_ZSYM(CCtx_reset); TSN2_ZSYM(CCtx_setPledgedSrcSize); TSN2_ZSYM(compressStream2);
    TSN2_ZSYM(createDCtx); TSN2_ZSYM(freeDCtx); TSN2_ZSYM(DCtx_setParameter); TSN2_ZSYM(DCtx_reset); TSN2_ZSYM(decompressStream);
    TSN2_ZSYM(isError); TSN2_ZSYM(getErrorCode); TSN2_ZSYM(getErrorString);
#undef TSN2_ZSYM
    if (ok) tsn2_zs.h = h;
  }
  if (!tsn2_zs.h) tsn2_unsup("node:zlib zstd without the system libzstd");
  return tsn2_zs.h != NULL;
}
static inline bool tsn2_zis_zstd(TsnZ2 *z) { return z->mode == TSN2_Z_ZSTD_COMPRESS || z->mode == TSN2_Z_ZSTD_DECOMPRESS; }
// Node's code of an error: the name of the enumerator
TSN2_FN const char *tsn2_zstd_code(int e) {
  switch (e) {
#define TSN2_ZE(n, name) case n: return "ZSTD_error_" #name
    TSN2_ZE(1, GENERIC); TSN2_ZE(10, prefix_unknown); TSN2_ZE(12, version_unsupported); TSN2_ZE(14, frameParameter_unsupported);
    TSN2_ZE(16, frameParameter_windowTooLarge); TSN2_ZE(20, corruption_detected); TSN2_ZE(22, checksum_wrong); TSN2_ZE(24, literals_headerWrong);
    TSN2_ZE(30, dictionary_corrupted); TSN2_ZE(32, dictionary_wrong); TSN2_ZE(34, dictionaryCreation_failed); TSN2_ZE(40, parameter_unsupported);
    TSN2_ZE(41, parameter_combination_unsupported); TSN2_ZE(42, parameter_outOfBound); TSN2_ZE(44, tableLog_tooLarge);
    TSN2_ZE(46, maxSymbolValue_tooLarge); TSN2_ZE(48, maxSymbolValue_tooSmall); TSN2_ZE(50, stabilityCondition_notRespected);
    TSN2_ZE(60, stage_wrong); TSN2_ZE(62, init_missing); TSN2_ZE(64, memory_allocation); TSN2_ZE(66, workSpace_tooSmall);
    TSN2_ZE(70, dstSize_tooSmall); TSN2_ZE(72, srcSize_wrong); TSN2_ZE(74, dstBuffer_null);
    TSN2_ZE(80, noForwardProgress_destFull); TSN2_ZE(82, noForwardProgress_inputEmpty);
#undef TSN2_ZE
  }
  return "ZSTD_error_GENERIC";
}
TSN2_FN int tsn2_zstd_err(TsnZ2 *z, size_t r) {
  int e = tsn2_zs.getErrorCode(r);
  return tsn2_zerr3(z, tsn2_zs.getErrorString(e), tsn2_zstd_code(e), e);
}
// __tsn2_zlib_zstd_init(ctx, params, pledged): params is a Uint32Array, 0xFFFFFFFF = not set; pledged: the source's size,
// -1 unknown. 0 ok, 1 no context, 2 a parameter was refused
TSN2_FN TsnV __tsn2_zlib_zstd_init(TsnV ctx, TsnV params, TsnV pledged) {
  TsnZ2 *z = tsn2_zctx(ctx); if (!z) return tsn2_unsup("zlib context");
  if (!tsn2_zstd_load()) return TSN2_UNDEF;
  bool enc = z->mode == TSN2_Z_ZSTD_COMPRESS;
  z->br = enc ? tsn2_zs.createCCtx() : tsn2_zs.createDCtx();
  if (!z->br) return tsn2_num(1);
  z->zs_pledged = tsn2_d(pledged);
  if (enc && tsn2_d(pledged) >= 0 && tsn2_zs.isError(tsn2_zs.CCtx_setPledgedSrcSize(z->br, (unsigned long long)tsn2_d(pledged)))) return tsn2_num(1);
  uint8_t *p; size_t n;
  if (tsn2_zview(params, &p, &n)) {
    for (size_t i = 0; i < n / 4; i++) {
      uint32_t v; memcpy(&v, p + 4 * i, 4);
      if (v == 0xFFFFFFFFu) continue;
      if (tsn2_zs.isError(enc ? tsn2_zs.CCtx_setParameter(z->br, (int)i, (int)v) : tsn2_zs.DCtx_setParameter(z->br, (int)i, (int)v))) return tsn2_num(2);
    }
  }
  return tsn2_num(0);
}
TSN2_FN void tsn2_zstd_free(TsnZ2 *z) {
  if (z->br) { if (z->mode == TSN2_Z_ZSTD_COMPRESS) tsn2_zs.freeCCtx(z->br); else tsn2_zs.freeDCtx(z->br); }
}
TSN2_FN TsnV tsn2_zstd_reset(TsnZ2 *z) {
  z->zs_ended = z->zs_fed = false; z->zs_held = 0;
  size_t r = z->mode == TSN2_Z_ZSTD_COMPRESS ? tsn2_zs.CCtx_reset(z->br, 1) : tsn2_zs.DCtx_reset(z->br, 1);
  return tsn2_num(tsn2_zs.isError(r) ? tsn2_zstd_err(z, r) : 0);
}
// may b be byte i of a frame's first four (a zstd frame, a skippable frame)?
TSN2_FNS bool tsn2_zstd_magic(const uint8_t *m, int i, uint8_t b) {
  static const uint8_t zs[4] = { 0x28, 0xB5, 0x2F, 0xFD }, sk[4] = { 0x50, 0x2A, 0x4D, 0x18 };
  if (i == 0) return b == 0x28 || (b & 0xF0) == 0x50;
  return b == (m[0] == 0x28 ? zs : sk)[i];
}
TSN2_FN int tsn2_zstd_write(TsnZ2 *z, int flush, const uint8_t *ip, size_t il, uint8_t *op, size_t ol, uint32_t *avail_out, uint32_t *avail_in) {
  TsnZsIn in = { ip ? ip : (const uint8_t *)"", il, 0 }; TsnZsOut out = { op, ol, 0 };
  int rc = 0; size_t r = 0;
  if (!z->br) return tsn2_zerr3(z, "Initialization failed", "ERR_ZLIB_INITIALIZATION_FAILED", -1);
  if (z->mode == TSN2_Z_ZSTD_COMPRESS) {
    // (libzstd forgets the pledged size when the whole source comes in one call: Node does not)
    if (flush == 2 && !z->zs_fed && z->zs_pledged >= 0 && z->zs_pledged != (double)il) { *avail_out = (uint32_t)ol; *avail_in = (uint32_t)il; return tsn2_zerr3(z, "Src size is incorrect", tsn2_zstd_code(72), 72); }
    z->zs_fed = true;
    r = tsn2_zs.compressStream2(z->br, &out, &in, flush);
    if (tsn2_zs.isError(r)) rc = tsn2_zstd_err(z, r);
  } else for (;;) {
    if (z->zs_ended) {   // after a frame: another one, or something else (left unread) or the end
      while (z->zs_held < 4 && in.pos < in.size && tsn2_zstd_magic(z->zs_magic, z->zs_held, ((const uint8_t *)in.src)[in.pos])) z->zs_magic[z->zs_held++] = ((const uint8_t *)in.src)[in.pos++];
      if (z->zs_held < 4) break;
      TsnZsIn mi = { z->zs_magic, 4, 0 };
      z->zs_held = 0; z->zs_ended = false;
      r = tsn2_zs.decompressStream(z->br, &out, &mi);
      if (tsn2_zs.isError(r)) { rc = tsn2_zstd_err(z, r); break; }
    }
    r = tsn2_zs.decompressStream(z->br, &out, &in);
    if (tsn2_zs.isError(r)) { rc = tsn2_zstd_err(z, r); break; }
    if (r == 0) { z->zs_ended = true; if (out.pos < out.size) continue; }
    else if (flush == 2 /* ZSTD_e_end */ && out.pos < out.size) rc = tsn2_zerr3(z, "unexpected end of file", "Z_BUF_ERROR", Z_BUF_ERROR);
    break;
  }
  *avail_out = (uint32_t)(out.size - out.pos); *avail_in = (uint32_t)(in.size - in.pos);
  return rc;
}
#endif
