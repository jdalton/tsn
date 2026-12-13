/* fflate's bits16 written as "position is an integer, byte array is a pointer": const bits16 = (d, p) => ((d[o] | (d[o+1] << 8) | (d[o+2] << 16)) >> (p & 7)), o = p >> 3.
   Only for comparing against the assembly (out-of-bounds reads as 0, same as tsn's tsn_ta_geti_z). */
#include <stdint.h>
#include <stddef.h>
uint32_t bits16(const uint8_t *d, size_t n, int64_t p) {
  int64_t o = p >> 3;
  uint32_t a = (uint64_t)o < n ? d[o] : 0, b = (uint64_t)(o + 1) < n ? d[o + 1] : 0, c = (uint64_t)(o + 2) < n ? d[o + 2] : 0;
  return (a | (b << 8) | (c << 16)) >> (p & 7);
}
