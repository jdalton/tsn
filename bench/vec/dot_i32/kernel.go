package main

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

func dot(a, b []int32) float64 {
	s := 0.0
	for i := range a {
		s += float64(a[i]) * float64(b[i])
	}
	return s
}

func bench(n int) {
	m := n >> 2
	da, db := fillBytes(m, 4), fillBytes(m, 5)
	a, b := make([]int32, m), make([]int32, m)
	for i := 0; i < m; i++ {
		a[i] = int32(da[i]) - 128
		b[i] = int32(db[i])<<8 - 32768
	}
	fmt.Println("dot_i32", n, num(dot(a, b)))
	timeit("time", n, n, func() float64 { return float64(int64(dot(a, b)) & 1023) })
}
