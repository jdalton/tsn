// noble's sha1 (SHA1 from src/legacy.ts + HashMD from src/_md.ts) ported sentence by sentence to Go: the same block splitting, the same 80-round loop,
// a global W[80], state A..E as struct fields; reads 32-bit words big-endian (DataView.getUint32(off, false)). Doesn't use crypto/sha1 (that's assembly).
// Data, warm-up, and timing are the same as sha1.ts: stderr prints `ms <milliseconds>`, stdout prints the digest.
package main

import (
	"encoding/binary"
	"encoding/hex"
	"fmt"
	"math/bits"
	"os"
	"time"
)

var sha1W [80]uint32

type SHA1 struct {
	buffer             [64]byte
	pos, length        int
	A, B, C, D, E      uint32
}

func newSHA1() *SHA1 {
	return &SHA1{A: 0x67452301, B: 0xefcdab89, C: 0x98badcfe, D: 0x10325476, E: 0xc3d2e1f0}
}

func chi(a, b, c uint32) uint32 { return (a & b) ^ (^a & c) }
func maj(a, b, c uint32) uint32 { return (a & b) ^ (a & c) ^ (b & c) }

func (h *SHA1) process(view []byte, offset int) {
	for i := 0; i < 16; i, offset = i+1, offset+4 {
		sha1W[i] = binary.BigEndian.Uint32(view[offset:])
	}
	for i := 16; i < 80; i++ {
		sha1W[i] = bits.RotateLeft32(sha1W[i-3]^sha1W[i-8]^sha1W[i-14]^sha1W[i-16], 1)
	}
	A, B, C, D, E := h.A, h.B, h.C, h.D, h.E
	for i := 0; i < 80; i++ {
		var F, K uint32
		if i < 20 {
			F, K = chi(B, C, D), 0x5a827999
		} else if i < 40 {
			F, K = B^C^D, 0x6ed9eba1
		} else if i < 60 {
			F, K = maj(B, C, D), 0x8f1bbcdc
		} else {
			F, K = B^C^D, 0xca62c1d6
		}
		T := bits.RotateLeft32(A, 5) + F + E + K + sha1W[i]
		E, D, C, B, A = D, C, bits.RotateLeft32(B, 30), A, T
	}
	h.A += A
	h.B += B
	h.C += C
	h.D += D
	h.E += E
}

func (h *SHA1) update(data []byte) {
	n := len(data)
	for pos := 0; pos < n; {
		take := min(64-h.pos, n-pos)
		if take == 64 {
			for ; 64 <= n-pos; pos += 64 {
				h.process(data, pos)
			}
			continue
		}
		copy(h.buffer[h.pos:], data[pos:pos+take])
		h.pos += take
		pos += take
		if h.pos == 64 {
			h.process(h.buffer[:], 0)
			h.pos = 0
		}
	}
	h.length += n
	clear(sha1W[:])
}

func (h *SHA1) digest() []byte {
	pos := h.pos
	h.buffer[pos] = 0x80
	pos++
	clear(h.buffer[pos:])
	if 8 > 64-pos {
		h.process(h.buffer[:], 0)
		pos = 0
	}
	for i := pos; i < 64; i++ {
		h.buffer[i] = 0
	}
	binary.BigEndian.PutUint64(h.buffer[56:], uint64(h.length*8))
	h.process(h.buffer[:], 0)
	out := make([]byte, 20)
	for i, v := range []uint32{h.A, h.B, h.C, h.D, h.E} {
		binary.BigEndian.PutUint32(out[4*i:], v)
	}
	return out
}

func sha1sum(d []byte) []byte { h := newSHA1(); h.update(d); return h.digest() }

func main() {
	const N = 32 * 1024 * 1024
	data := make([]byte, N)
	x := 12345
	for i := 0; i < N; i++ {
		x = (x * 48271) % 2147483647
		data[i] = byte(x & 255)
	}
	sha1sum(data[:1024*1024])
	t0 := time.Now()
	h := sha1sum(data)
	dt := time.Since(t0).Milliseconds()
	fmt.Println("sha1", hex.EncodeToString(h))
	fmt.Fprintf(os.Stderr, "ms %d\n", dt)
}
