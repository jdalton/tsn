package main

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

func adler(d []byte) uint32 {
	var a, b uint32 = 1, 0
	for _, x := range d {
		a = (a + uint32(x)) % 65521
		b = (b + a) % 65521
	}
	return b<<16 | a
}

func bench(n int) {
	d := fillBytes(n, 1)
	fmt.Println("adler32_naive", n, adler(d))
	timeit("time", n, n, func() float64 { return float64(adler(d) & 1023) })
}
