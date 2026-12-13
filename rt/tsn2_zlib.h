// node:zlib natives for v2 (lib/node/zlib.ts): Node's ZlibContext / BrotliEncoderContext / BrotliDecoderContext
// (src/node_zlib.cc) over the system libz / libbrotlienc / libbrotlidec / libzstd (tsn2_zstd.h). The libraries are loaded with dlopen on first use,
// so a program links with nothing extra; a missing library reports `v2: … not supported yet` (never a different result).
// Included by tsn2_node.h when the generated C defines TSN2_ZLIB (the link set "zlib", src/lir_opt.rs: the program calls a __tsn2_zlib_ / __tsn2_brotli_ native).
//
// A context is malloc'd (zlib keeps a pointer back to its z_stream, so it must not move) and its address is kept in an
// 8-byte Uint8Array that zlib.ts holds (`ctx`); close frees it and clears the address. A context the program never closes
// is not freed (as ArrayBuffer storage, until finalizers exist).
#ifndef TSN2_ZLIB_H
#define TSN2_ZLIB_H
#include <dlfcn.h>
#include <zlib.h>

// Node's modes (zlib.constants.DEFLATE ...)
enum { TSN2_Z_NONE, TSN2_Z_DEFLATE, TSN2_Z_INFLATE, TSN2_Z_GZIP, TSN2_Z_GUNZIP, TSN2_Z_DEFLATERAW, TSN2_Z_INFLATERAW, TSN2_Z_UNZIP,
       TSN2_Z_BROTLI_DECODE, TSN2_Z_BROTLI_ENCODE, TSN2_Z_ZSTD_COMPRESS, TSN2_Z_ZSTD_DECOMPRESS };

// ---- the libraries ----
TSN2_VAR struct {
  int z_tried, br_tried;
  void *z, *bre, *brd;
  int (*deflateInit2_)(z_streamp, int, int, int, int, int, const char *, int);
  int (*deflate)(z_streamp, int);
  int (*deflateEnd)(z_streamp);
  int (*deflateReset)(z_streamp);
  int (*deflateParams)(z_streamp, int, int);
  int (*deflateSetDictionary)(z_streamp, const Bytef *, uInt);
  int (*inflateInit2_)(z_streamp, int, const char *, int);
  int (*inflate)(z_streamp, int);
  int (*inflateEnd)(z_streamp);
  int (*inflateReset)(z_streamp);
  int (*inflateSetDictionary)(z_streamp, const Bytef *, uInt);
  uLong (*crc32)(uLong, const Bytef *, uInt);
  void *(*be_create)(void *, void *, void *);
  int (*be_param)(void *, int, uint32_t);
  int (*be_stream)(void *, int, size_t *, const uint8_t **, size_t *, uint8_t **, size_t *);
  void (*be_destroy)(void *);
  void *(*bd_create)(void *, void *, void *);
  int (*bd_param)(void *, int, uint32_t);
  int (*bd_stream)(void *, size_t *, const uint8_t **, size_t *, uint8_t **, size_t *);
  int (*bd_errcode)(void *);
  const char *(*bd_errstr)(int);
  void (*bd_destroy)(void *);
} tsn2_zl;

TSN2_FN bool tsn2_zlib_load(void) {
  if (!tsn2_zl.z_tried) {
    tsn2_zl.z_tried = 1;
#ifdef __APPLE__
    void *h = dlopen("/usr/lib/libz.1.dylib", RTLD_NOW | RTLD_LOCAL);
    if (!h) h = dlopen("libz.1.dylib", RTLD_NOW | RTLD_LOCAL);
#else
    void *h = dlopen("libz.so.1", RTLD_NOW | RTLD_LOCAL);
#endif
    if (h) {
#define TSN2_ZSYM(f) *(void **)(&tsn2_zl.f) = dlsym(h, #f)
      TSN2_ZSYM(deflateInit2_); TSN2_ZSYM(deflate); TSN2_ZSYM(deflateEnd); TSN2_ZSYM(deflateReset); TSN2_ZSYM(deflateParams);
      TSN2_ZSYM(deflateSetDictionary); TSN2_ZSYM(inflateInit2_); TSN2_ZSYM(inflate); TSN2_ZSYM(inflateEnd); TSN2_ZSYM(inflateReset);
      TSN2_ZSYM(inflateSetDictionary); TSN2_ZSYM(crc32);
#undef TSN2_ZSYM
      if (tsn2_zl.deflateInit2_ && tsn2_zl.inflateInit2_ && tsn2_zl.crc32 && tsn2_zl.inflateSetDictionary) tsn2_zl.z = h;
    }
  }
  if (!tsn2_zl.z) tsn2_unsup("node:zlib without the system zlib (libz.so.1)");
  return tsn2_zl.z != NULL;
}
TSN2_FN bool tsn2_brotli_load(void) {
  if (!tsn2_zl.br_tried) {
    tsn2_zl.br_tried = 1;
#ifdef __APPLE__
    static const char *const ep[] = { "libbrotlienc.1.dylib", "/opt/homebrew/lib/libbrotlienc.1.dylib", "/opt/homebrew/lib/libbrotlienc.dylib", "/usr/local/lib/libbrotlienc.dylib" };
    static const char *const dp[] = { "libbrotlidec.1.dylib", "/opt/homebrew/lib/libbrotlidec.1.dylib", "/opt/homebrew/lib/libbrotlidec.dylib", "/usr/local/lib/libbrotlidec.dylib" };
    void *e = NULL, *d = NULL;
    for (size_t i = 0; i < sizeof ep / sizeof ep[0] && !e; i++) e = dlopen(ep[i], RTLD_NOW | RTLD_LOCAL);
    for (size_t i = 0; i < sizeof dp / sizeof dp[0] && !d; i++) d = dlopen(dp[i], RTLD_NOW | RTLD_LOCAL);
#else
    void *e = dlopen("libbrotlienc.so.1", RTLD_NOW | RTLD_LOCAL), *d = dlopen("libbrotlidec.so.1", RTLD_NOW | RTLD_LOCAL);
#endif
    if (e && d) {
      *(void **)(&tsn2_zl.be_create) = dlsym(e, "BrotliEncoderCreateInstance");
      *(void **)(&tsn2_zl.be_param) = dlsym(e, "BrotliEncoderSetParameter");
      *(void **)(&tsn2_zl.be_stream) = dlsym(e, "BrotliEncoderCompressStream");
      *(void **)(&tsn2_zl.be_destroy) = dlsym(e, "BrotliEncoderDestroyInstance");
      *(void **)(&tsn2_zl.bd_create) = dlsym(d, "BrotliDecoderCreateInstance");
      *(void **)(&tsn2_zl.bd_param) = dlsym(d, "BrotliDecoderSetParameter");
      *(void **)(&tsn2_zl.bd_stream) = dlsym(d, "BrotliDecoderDecompressStream");
      *(void **)(&tsn2_zl.bd_errcode) = dlsym(d, "BrotliDecoderGetErrorCode");
      *(void **)(&tsn2_zl.bd_errstr) = dlsym(d, "BrotliDecoderErrorString");
      *(void **)(&tsn2_zl.bd_destroy) = dlsym(d, "BrotliDecoderDestroyInstance");
      if (tsn2_zl.be_create && tsn2_zl.be_stream && tsn2_zl.bd_create && tsn2_zl.bd_stream && tsn2_zl.bd_errstr) { tsn2_zl.bre = e; tsn2_zl.brd = d; }
    }
  }
  if (!tsn2_zl.bre) tsn2_unsup("node:zlib brotli without the system libbrotlienc / libbrotlidec");
  return tsn2_zl.bre != NULL;
}

// ---- contexts ----
typedef struct {
  int mode, init_done, level, window_bits, mem_level, strategy, flush, err;
  int gzip_id_bytes_read;
  z_stream strm;
  uint8_t *dict; size_t dict_len;
  void *br;                      // brotli state
  int br_result, br_error;       // last result / decoder error code
  char br_errstr[96];
  bool zs_ended, zs_fed; double zs_pledged; int zs_held; uint8_t zs_magic[4];   // zstd (tsn2_zstd.h)
  // the error of the last call (message, code, errno), read by zlib.ts after a non-zero return
  char msg[160], code[96]; int errnum;
} TsnZ2;

TSN2_FN TsnZ2 *tsn2_zctx(TsnV ctx) {
  if (!tsn2_is_bytes(ctx)) return NULL;
  TsnTA2 *t = tsn2_ta(ctx);
  if (tsn2_ta_bytes(t) < sizeof(void *)) return NULL;
  TsnZ2 *z; memcpy(&z, tsn2_ta_ptr(t), sizeof z); return z;
}
TSN2_FN bool tsn2_zview(TsnV v, uint8_t **p, size_t *n) {
  if (!tsn2_is_bytes(v)) return false;
  TsnTA2 *t = tsn2_ta(v); *p = tsn2_ta_ptr(t); *n = tsn2_ta_bytes(t); return true;
}
TSN2_FN const char *tsn2_zstrerror(int err) {
  switch (err) {
    case Z_OK: return "Z_OK"; case Z_STREAM_END: return "Z_STREAM_END"; case Z_NEED_DICT: return "Z_NEED_DICT";
    case Z_ERRNO: return "Z_ERRNO"; case Z_STREAM_ERROR: return "Z_STREAM_ERROR"; case Z_DATA_ERROR: return "Z_DATA_ERROR";
    case Z_MEM_ERROR: return "Z_MEM_ERROR"; case Z_BUF_ERROR: return "Z_BUF_ERROR"; case Z_VERSION_ERROR: return "Z_VERSION_ERROR";
  }
  return "Z_UNKNOWN_ERROR";
}
// ZlibContext::ErrorForMessage: zlib's own message wins
TSN2_FN int tsn2_zerr(TsnZ2 *z, const char *message) {
  if (z->strm.msg) message = z->strm.msg;
  snprintf(z->msg, sizeof z->msg, "%s", message);
  snprintf(z->code, sizeof z->code, "%s", tsn2_zstrerror(z->err));
  z->errnum = z->err;
  return 1;
}
TSN2_FN int tsn2_zerr3(TsnZ2 *z, const char *message, const char *code, int errnum) {
  snprintf(z->msg, sizeof z->msg, "%s", message); snprintf(z->code, sizeof z->code, "%s", code); z->errnum = errnum; return 1;
}
TSN2_FN bool tsn2_zis_brotli(TsnZ2 *z) { return z->mode == TSN2_Z_BROTLI_DECODE || z->mode == TSN2_Z_BROTLI_ENCODE; }

#include "tsn2_zstd.h"

// __tsn2_zlib_new(ctx, mode): allocate a context, its address into ctx (an 8-byte Uint8Array)
TSN2_FN TsnV __tsn2_zlib_new(TsnV ctx, TsnV mode) {
  uint8_t *p; size_t n;
  if (!tsn2_zview(ctx, &p, &n) || n < sizeof(void *)) return tsn2_unsup("zlib context");
  TsnZ2 *z = (TsnZ2 *)calloc(1, sizeof(TsnZ2)); if (!z) tsn2_oom();
  z->mode = tsn2_node_int(mode);
  memcpy(p, &z, sizeof z);
  return TSN2_UNDEF;
}

TSN2_FN int tsn2_zset_dictionary(TsnZ2 *z) {
  if (!z->dict_len) return 0;
  z->err = Z_OK;
  switch (z->mode) {
    case TSN2_Z_DEFLATE: case TSN2_Z_DEFLATERAW: z->err = tsn2_zl.deflateSetDictionary(&z->strm, z->dict, (uInt)z->dict_len); break;
    case TSN2_Z_INFLATERAW: z->err = tsn2_zl.inflateSetDictionary(&z->strm, z->dict, (uInt)z->dict_len); break;
    default: break;
  }
  if (z->err != Z_OK) return tsn2_zerr(z, "Failed to set dictionary");
  return 0;
}
// ZlibContext::InitZlib (Node defers it to the first write / reset / params)
TSN2_FN int tsn2_zinit_lazy(TsnZ2 *z) {
  if (z->init_done) return 0;
  z->init_done = 1;
  switch (z->mode) {
    case TSN2_Z_DEFLATE: case TSN2_Z_GZIP: case TSN2_Z_DEFLATERAW:
      z->err = tsn2_zl.deflateInit2_(&z->strm, z->level, Z_DEFLATED, z->window_bits, z->mem_level, z->strategy, ZLIB_VERSION, (int)sizeof(z_stream)); break;
    case TSN2_Z_INFLATE: case TSN2_Z_GUNZIP: case TSN2_Z_INFLATERAW: case TSN2_Z_UNZIP:
      z->err = tsn2_zl.inflateInit2_(&z->strm, z->window_bits, ZLIB_VERSION, (int)sizeof(z_stream)); break;
    default: return 0;
  }
  if (z->err != Z_OK) { free(z->dict); z->dict = NULL; z->dict_len = 0; z->mode = TSN2_Z_NONE; return tsn2_zerr(z, "zlib error"); }
  return tsn2_zset_dictionary(z);
}

// __tsn2_zlib_init(ctx, windowBits, level, memLevel, strategy, dictionary|undefined): 0, or 1 with the error in the context
TSN2_FN TsnV __tsn2_zlib_init(TsnV ctx, TsnV wb, TsnV level, TsnV memlevel, TsnV strategy, TsnV dict) {
  TsnZ2 *z = tsn2_zctx(ctx); if (!z) return tsn2_unsup("zlib context");
  if (!tsn2_zlib_load()) return TSN2_UNDEF;
  z->level = tsn2_node_int(level); z->window_bits = tsn2_node_int(wb); z->mem_level = tsn2_node_int(memlevel); z->strategy = tsn2_node_int(strategy);
  z->flush = Z_NO_FLUSH; z->err = Z_OK;
  switch (z->mode) {
    case TSN2_Z_GZIP: case TSN2_Z_GUNZIP: z->window_bits += 16; break;
    case TSN2_Z_UNZIP: z->window_bits += 32; break;
    case TSN2_Z_DEFLATERAW: case TSN2_Z_INFLATERAW: z->window_bits *= -1; break;
  }
  uint8_t *d; size_t dn;
  if (tsn2_zview(dict, &d, &dn) && dn) { z->dict = (uint8_t *)malloc(dn); memcpy(z->dict, d, dn); z->dict_len = dn; }
  return tsn2_num(0);
}

// __tsn2_brotli_init(ctx, params): params is a Uint32Array, 0xFFFFFFFF = not set. 0 ok, 1 failed (ERR_ZLIB_INITIALIZATION_FAILED)
TSN2_FN TsnV __tsn2_brotli_init(TsnV ctx, TsnV params) {
  TsnZ2 *z = tsn2_zctx(ctx); if (!z) return tsn2_unsup("zlib context");
  if (!tsn2_brotli_load()) return TSN2_UNDEF;
  bool enc = z->mode == TSN2_Z_BROTLI_ENCODE;
  z->br = enc ? tsn2_zl.be_create(NULL, NULL, NULL) : tsn2_zl.bd_create(NULL, NULL, NULL);
  z->init_done = 1;
  if (!z->br) return tsn2_num(1);
  uint8_t *p; size_t n;
  if (tsn2_zview(params, &p, &n)) {
    for (size_t i = 0; i < n / 4; i++) {
      uint32_t v; memcpy(&v, p + 4 * i, 4);
      if (v == 0xFFFFFFFFu) continue;
      if (!(enc ? tsn2_zl.be_param(z->br, (int)i, v) : tsn2_zl.bd_param(z->br, (int)i, v))) return tsn2_num(1);
    }
  }
  return tsn2_num(0);
}

// ZlibContext::DoThreadPoolWork + GetErrorInfo
TSN2_FN int tsn2_zwork(TsnZ2 *z) {
  const uint8_t *next_expected_header_byte = NULL;
  switch (z->mode) {
    case TSN2_Z_DEFLATE: case TSN2_Z_GZIP: case TSN2_Z_DEFLATERAW:
      z->err = tsn2_zl.deflate(&z->strm, z->flush);
      break;
    case TSN2_Z_UNZIP:
      if (z->strm.avail_in > 0) next_expected_header_byte = z->strm.next_in;
      switch (z->gzip_id_bytes_read) {
        case 0:
          if (next_expected_header_byte == NULL) break;
          if (*next_expected_header_byte == 0x1f) {
            z->gzip_id_bytes_read = 1; next_expected_header_byte++;
            if (z->strm.avail_in == 1) break;   // the only available byte was already read
          } else { z->mode = TSN2_Z_INFLATE; break; }
          /* fallthrough */
        case 1:
          if (next_expected_header_byte == NULL) break;
          if (*next_expected_header_byte == 0x8b) { z->gzip_id_bytes_read = 2; z->mode = TSN2_Z_GUNZIP; }
          else z->mode = TSN2_Z_INFLATE;
          break;
        default: break;
      }
      /* fallthrough */
    case TSN2_Z_INFLATE: case TSN2_Z_GUNZIP: case TSN2_Z_INFLATERAW:
      z->err = tsn2_zl.inflate(&z->strm, z->flush);
      if (z->mode != TSN2_Z_INFLATERAW && z->err == Z_NEED_DICT && z->dict_len) {
        z->err = tsn2_zl.inflateSetDictionary(&z->strm, z->dict, (uInt)z->dict_len);
        if (z->err == Z_OK) z->err = tsn2_zl.inflate(&z->strm, z->flush);
        else if (z->err == Z_DATA_ERROR) z->err = Z_NEED_DICT;   // both "data error" and "need dictionary" mean a bad dictionary
      }
      while (z->strm.avail_in > 0 && z->mode == TSN2_Z_GUNZIP && z->err == Z_STREAM_END && z->strm.next_in[0] != 0x00) {
        // another gzip member in the same input (or trailing garbage)
        z->err = tsn2_zl.inflateReset(&z->strm);
        z->err = tsn2_zl.inflate(&z->strm, z->flush);
      }
      break;
    default: break;
  }
  switch (z->err) {
    case Z_OK: case Z_BUF_ERROR:
      if (z->strm.avail_out != 0 && z->flush == Z_FINISH) return tsn2_zerr(z, "unexpected end of file");
      /* fallthrough */
    case Z_STREAM_END: break;
    case Z_NEED_DICT: return tsn2_zerr(z, z->dict_len ? "Bad dictionary" : "Missing dictionary");
    default: return tsn2_zerr(z, "Zlib error");
  }
  return 0;
}

// __tsn2_zlib_write(ctx, flush, in, inOff, inLen, out, outOff, outLen, state): one write, Node's handle.writeSync;
// state (Uint32Array(2)) gets [availOutAfter, availInAfter]. 0, or 1 with the error in the context (__tsn2_zlib_error)
TSN2_FN TsnV __tsn2_zlib_write(TsnV ctx, TsnV flush, TsnV in, TsnV inoff, TsnV inlen, TsnV out, TsnV outoff, TsnV outlen, TsnV state) {
  TsnZ2 *z = tsn2_zctx(ctx); if (!z) return tsn2_unsup("zlib write after close");
  uint8_t *ip = NULL, *op, *sp; size_t in_n = 0, out_n, sn;
  if (!tsn2_zview(out, &op, &out_n) || !tsn2_zview(state, &sp, &sn) || sn < 8) return tsn2_unsup("zlib write buffers");
  if (in != TSN2_UNDEF && !tsn2_zview(in, &ip, &in_n)) return tsn2_unsup("zlib write input");
  size_t io = (size_t)tsn2_node_int(inoff), il = (size_t)tsn2_node_int(inlen), oo = (size_t)tsn2_node_int(outoff), ol = (size_t)tsn2_node_int(outlen);
  if (io + il > in_n || oo + ol > out_n) return tsn2_unsup("zlib write out of the buffers");
  int rc = 0;
  uint32_t avail_out, avail_in;
  if (tsn2_zis_zstd(z)) rc = tsn2_zstd_write(z, tsn2_node_int(flush), ip ? ip + io : NULL, il, op + oo, ol, &avail_out, &avail_in);
  else if (tsn2_zis_brotli(z)) {
    if (!z->br) return tsn2_unsup("brotli write before init");
    size_t ai = il, ao = ol; const uint8_t *ni = ip ? ip + io : (const uint8_t *)""; uint8_t *no = op + oo;
    int fl = tsn2_node_int(flush);
    if (z->mode == TSN2_Z_BROTLI_ENCODE) {
      z->br_result = tsn2_zl.be_stream(z->br, fl, &ai, &ni, &ao, &no, NULL);
      if (!z->br_result) rc = tsn2_zerr3(z, "Compression failed", "ERR_BROTLI_COMPRESSION_FAILED", -1);
    } else {
      z->br_result = tsn2_zl.bd_stream(z->br, &ai, &ni, &ao, &no, NULL);
      if (z->br_result == 0) {
        z->br_error = tsn2_zl.bd_errcode(z->br);
        snprintf(z->br_errstr, sizeof z->br_errstr, "ERR_%s", tsn2_zl.bd_errstr(z->br_error));
        rc = tsn2_zerr3(z, "Decompression failed", z->br_errstr, z->br_error);
      } else if (fl == 2 /* BROTLI_OPERATION_FINISH */ && z->br_result == 2 /* NEEDS_MORE_INPUT */) {
        rc = tsn2_zerr3(z, "unexpected end of file", "Z_BUF_ERROR", Z_BUF_ERROR);
      }
    }
    avail_out = (uint32_t)ao; avail_in = (uint32_t)ai;
  } else {
    if (tsn2_zinit_lazy(z)) return tsn2_num(1);
    if (z->mode == TSN2_Z_NONE) return tsn2_unsup("zlib write on a failed stream");
    z->flush = tsn2_node_int(flush);
    z->strm.avail_in = (uInt)il; z->strm.next_in = ip ? ip + io : NULL;
    z->strm.avail_out = (uInt)ol; z->strm.next_out = op + oo;
    rc = tsn2_zwork(z);
    avail_out = z->strm.avail_out; avail_in = z->strm.avail_in;
  }
  memcpy(sp, &avail_out, 4); memcpy(sp + 4, &avail_in, 4);
  return tsn2_num(rc);
}

// the last error: [message, code, errno]
TSN2_FN TsnV __tsn2_zlib_error(TsnV ctx) {
  TsnZ2 *z = tsn2_zctx(ctx); if (!z) return tsn2_unsup("zlib error after close");
  TsnV a[3] = { TSN2_UNDEF, TSN2_UNDEF, tsn2_num(z->errnum) };   // (stack: scanned conservatively)
  a[0] = tsn2_node_str(z->msg); a[1] = tsn2_node_str(z->code);
  return tsn2_new_arr(3, a);
}

// reset: 0, or 1 with the error
TSN2_FN TsnV __tsn2_zlib_reset(TsnV ctx) {
  TsnZ2 *z = tsn2_zctx(ctx); if (!z) return tsn2_unsup("zlib reset after close");
  if (tsn2_zis_zstd(z)) return tsn2_zstd_reset(z);
  if (tsn2_zis_brotli(z)) {
    // BrotliContext::ResetStream: a new instance (Node does not re-apply the init params)
    bool enc = z->mode == TSN2_Z_BROTLI_ENCODE;
    if (z->br) { if (enc) tsn2_zl.be_destroy(z->br); else tsn2_zl.bd_destroy(z->br); }
    z->br = enc ? tsn2_zl.be_create(NULL, NULL, NULL) : tsn2_zl.bd_create(NULL, NULL, NULL);
    z->br_error = 0;
    if (!z->br) return tsn2_num(tsn2_zerr3(z, "Initialization failed", "ERR_ZLIB_INITIALIZATION_FAILED", -1));
    return tsn2_num(0);
  }
  bool first = !z->init_done;
  if (tsn2_zinit_lazy(z) && first) return tsn2_num(tsn2_zerr(z, "Failed to init stream before reset"));
  z->err = Z_OK;
  switch (z->mode) {
    case TSN2_Z_DEFLATE: case TSN2_Z_DEFLATERAW: case TSN2_Z_GZIP: z->err = tsn2_zl.deflateReset(&z->strm); break;
    case TSN2_Z_INFLATE: case TSN2_Z_INFLATERAW: case TSN2_Z_GUNZIP: z->err = tsn2_zl.inflateReset(&z->strm); break;
    default: break;
  }
  if (z->err != Z_OK) return tsn2_num(tsn2_zerr(z, "Failed to reset stream"));
  return tsn2_num(tsn2_zset_dictionary(z));
}

// params(level, strategy): 0, or 1 with the error
TSN2_FN TsnV __tsn2_zlib_params(TsnV ctx, TsnV level, TsnV strategy) {
  TsnZ2 *z = tsn2_zctx(ctx); if (!z) return tsn2_unsup("zlib params after close");
  if (tsn2_zinit_lazy(z)) return tsn2_num(1);
  z->err = Z_OK;
  switch (z->mode) {
    case TSN2_Z_DEFLATE: case TSN2_Z_DEFLATERAW: z->err = tsn2_zl.deflateParams(&z->strm, tsn2_node_int(level), tsn2_node_int(strategy)); break;
    default: break;
  }
  if (z->err != Z_OK && z->err != Z_BUF_ERROR) return tsn2_num(tsn2_zerr(z, "Failed to set parameters"));
  return tsn2_num(0);
}

TSN2_FN TsnV __tsn2_zlib_close(TsnV ctx) {
  TsnZ2 *z = tsn2_zctx(ctx); if (!z) return TSN2_UNDEF;
  if (tsn2_zis_zstd(z)) tsn2_zstd_free(z);
  else if (tsn2_zis_brotli(z)) {
    if (z->br) { if (z->mode == TSN2_Z_BROTLI_ENCODE) tsn2_zl.be_destroy(z->br); else tsn2_zl.bd_destroy(z->br); }
  } else if (z->init_done) {
    switch (z->mode) {
      case TSN2_Z_DEFLATE: case TSN2_Z_GZIP: case TSN2_Z_DEFLATERAW: tsn2_zl.deflateEnd(&z->strm); break;
      case TSN2_Z_INFLATE: case TSN2_Z_GUNZIP: case TSN2_Z_INFLATERAW: case TSN2_Z_UNZIP: tsn2_zl.inflateEnd(&z->strm); break;
      default: break;
    }
  }
  free(z->dict); free(z);
  memset(tsn2_ta_ptr(tsn2_ta(ctx)), 0, sizeof(void *));
  return TSN2_UNDEF;
}

// crc32(data view, value)
TSN2_FN TsnV __tsn2_zlib_crc32(TsnV data, TsnV value) {
  uint8_t *p; size_t n;
  if (!tsn2_zview(data, &p, &n)) return tsn2_unsup("zlib.crc32 of a non-view");
  if (!tsn2_zlib_load()) return TSN2_UNDEF;
  uLong c = (uLong)(uint32_t)tsn2_toi32(tsn2_tonum(value));
  while (n > 0) { uInt k = n > 0x40000000u ? 0x40000000u : (uInt)n; c = tsn2_zl.crc32(c, p, k); p += k; n -= k; }
  return tsn2_num((double)(uint32_t)c);
}
#endif
