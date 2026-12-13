package main

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

import "hash/adler32"
import "math/bits"

// fflate's algorithm in Go.
func adlerFflate(d []byte) uint32 {
	var n, m uint32 = 1, 0
	l := len(d)
	for i := 0; i != l; {
		e := i + 2655
		if e > l {
			e = l
		}
		for ; i < e; i++ {
			n += uint32(d[i])
			m += n
		}
		n, m = (n&65535)+15*(n>>16), (m&65535)+15*(m>>16)
	}
	n %= 65521
	m %= 65521
	return m<<16 | n
}

func bench(n int) {
	d := fillBytes(n, 1)
	a := adlerFflate(d)
	if adler32.Checksum(d) != a {
		panic("stdlib disagrees")
	}
	fmt.Println("adler32", n, bits.ReverseBytes32(a))
	timeit("time", n, n, func() float64 { return float64(adlerFflate(d) & 1023) })
	timeit("time-lib(hash/adler32)", n, n, func() float64 { return float64(adler32.Checksum(d) & 1023) })
}
