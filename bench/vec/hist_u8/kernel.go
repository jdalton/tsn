package main

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

func histogram(d []byte, h *[256]uint32) {
	*h = [256]uint32{}
	for _, x := range d {
		h[x]++
	}
}

func bench(n int) {
	d := fillBytes(n, 1)
	var h [256]uint32
	histogram(d, &h)
	var c int32
	for i := 0; i < 256; i++ {
		c = c*31 + int32(h[i])
	}
	fmt.Println("hist_u8", n, c, h[0], h[255])
	timeit("time", n, n, func() float64 { histogram(d, &h); return float64(h[7]) })
}
