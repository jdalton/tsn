// Exercise the actual x86 helpers against a binary64 decoder that uses no FP casts.
#include "tsn2.h"
#include "tsn2_node.h"

#if !defined(__x86_64__) || !defined(__SSE2__)
#error This check targets the SSE2 implementation of tsn2p_shadow_of.
#endif

static unsigned cases;

static void check(uint64_t bits) {
    double x;
    memcpy(&x, &bits, 8);
    bool negative = bits >> 63;
    uint64_t magnitude = bits & (UINT64_MAX >> 1);
    int exp = (int)(magnitude >> 52) - 1023;
    uint64_t fraction = bits & ((1ull << 52) - 1);
    uint64_t sig = fraction | (1ull << 52);
    bool valid = exp < 63 || (negative && exp == 63 && !fraction);
    bool exact = magnitude == 0 || (valid && exp >= 0 &&
                  (exp >= 52 || !(sig & ((1ull << (52 - exp)) - 1))));
    // Unsigned arithmetic also handles INT64_MIN and the invalid sentinel.
    uint64_t truncated = 1ull << 63;
    if (exp < 63) {
        uint64_t n = exp < 0 ? 0 : exp < 52 ? sig >> (52 - exp) : sig << (exp - 52);
        truncated = negative ? 0 - n : n;
    }

    int64_t j, k;
    bool shadow = tsn2p_shadow_of(x, &j);
    bool index = tsn2p_index_of(x, &k);
    if ((uint64_t)j != truncated || (uint64_t)k != truncated || index != exact ||
        shadow != (exact && bits != (1ull << 63)) ||
        tsn2p_jbig(j) != (j < -(1ll << 51) || j >= (1ll << 51))) {
        fprintf(stderr, "bits=%016llx j=%lld k=%lld shadow=%d index=%d\n",
                (unsigned long long)bits, (long long)j, (long long)k, shadow, index);
        exit(1);
    }
    cases++;
}

int main(int argc, char **argv) {
    // All exponents, both signs, adjacent bit patterns including subnormals,
    // NaN payloads, the int64 endpoints, and the +/-2^51 cutoffs.
    for (uint64_t e = 0; e < 4096; ++e) {
        uint64_t base = e << 52;
        check(base - 1);
        check(base);
        check(base + 1);
        check(base | (1ull << 51));
    }
    uint64_t seed = 0x5eed;
    for (int i = 0; i < 1000000; ++i) {
        seed ^= seed << 13;
        seed ^= seed >> 7;
        seed ^= seed << 17;
        check(seed);
    }
    printf("x86 guard OK (%u inputs)\n", cases);
    return 0;
}
