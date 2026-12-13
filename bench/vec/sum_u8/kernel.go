package main

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

func sum(d []byte) int {
	s := 0
	for _, x := range d {
		s += int(x)
	}
	return s
}

func bench(n int) {
	d := fillBytes(n, 1)
	fmt.Println("sum_u8", n, sum(d))
	timeit("time", n, n, func() float64 { return float64(sum(d)) })
}
