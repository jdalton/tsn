package main

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

import "bytes"

func find(d []byte, v byte) int {
	for i, x := range d {
		if x == v {
			return i
		}
	}
	return -1
}

func bench(n int) {
	d := fillBytes(n, 1)
	for i := range d {
		if d[i] == 255 {
			d[i] = 254
		}
	}
	d[n-1] = 255
	fmt.Println("indexof_u8", n, find(d, 255), find(d, 254), find(d, 77))
	timeit("time", n, n, func() float64 { return float64(find(d, 255)) })
	timeit("time-lib(bytes.IndexByte)", n, n, func() float64 { return float64(bytes.IndexByte(d, 255)) })
}
