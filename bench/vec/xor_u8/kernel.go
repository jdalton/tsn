package main

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

func xorInto(a, b, out []byte) {
	for i := range out {
		out[i] = a[i] ^ b[i]
	}
}

func hashBytes(d []byte) int32 {
	var h int32
	for _, x := range d {
		h = h*31 + int32(x)
	}
	return h
}

func bench(n int) {
	a, b, out := fillBytes(n, 1), fillBytes(n, 2), make([]byte, n)
	xorInto(a, b, out)
	fmt.Println("xor_u8", n, hashBytes(out))
	timeit("time", n, n, func() float64 { xorInto(a, b, out); return float64(out[n>>1]) })
}
