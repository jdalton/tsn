#!/usr/bin/env python3
"""消融 c（类型化数组的间接层）用的运行时副本：python3 patch_rt.py <原 rt 目录> <新目录>
视图（TsnView）里多存一个算好的数据指针 p = buffer->data + off，tsn_view_ptr 直接给 p：
每次取元素从“视图 → ArrayBuffer → data，再加 off”两次读内存变成一次。只改副本，不动 rt/。"""
import shutil, sys
src, dst = sys.argv[1], sys.argv[2]
shutil.rmtree(dst, ignore_errors=True); shutil.copytree(src, dst)
p = dst + '/tsn_bytes.h'; s = open(p).read()
a = 'size_t off; size_t len; uint8_t kind; };'
b = 'v->f_buffer = b; v->off = off; v->len = len;'
c = 'static inline uint8_t *tsn_view_ptr(const TsnView *v) { return v->f_buffer->data + v->off; }'
for x in (a, b, c): assert s.count(x) == 1, x
s = s.replace(a, 'size_t off; size_t len; uint8_t kind; uint8_t *p; };')
s = s.replace(b, b + ' v->p = b->data + off;')
s = s.replace(c, 'static inline uint8_t *tsn_view_ptr(const TsnView *v) { return v->p; }')
open(p, 'w').write(s)
