package main

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

import "hash/crc32"

var table [256]uint32

func crc(d []byte) uint32 {
	c := ^uint32(0)
	for _, x := range d {
		c = table[byte(c)^x] ^ (c >> 8)
	}
	return ^c
}

func bench(n int) {
	for i := range table {
		c := uint32(i)
		for k := 0; k < 8; k++ {
			if c&1 != 0 {
				c = 0xEDB88320 ^ (c >> 1)
			} else {
				c >>= 1
			}
		}
		table[i] = c
	}
	d := fillBytes(n, 1)
	if crc32.ChecksumIEEE(d) != crc(d) {
		panic("stdlib disagrees")
	}
	fmt.Println("crc32_zlib", n, crc(d))
	timeit("time", n, n, func() float64 { return float64(crc(d) & 1023) })
	timeit("time-lib(hash/crc32)", n, n, func() float64 { return float64(crc32.ChecksumIEEE(d) & 1023) })
}
