package main

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

import "encoding/binary"

func dot(a, b []int32) int32 {
	var s int32
	for i := range a {
		s += a[i] * b[i]
	}
	return s
}

func bench(n int) {
	m := n >> 2
	da, db := fillBytes(n, 4), fillBytes(n, 5)
	a, b := make([]int32, m), make([]int32, m)
	for i := 0; i < m; i++ {
		a[i] = int32(binary.LittleEndian.Uint32(da[4*i:]))
		b[i] = int32(binary.LittleEndian.Uint32(db[4*i:]))
	}
	fmt.Println("dot_i32_imul", n, dot(a, b), m)
	timeit("time", n, n, func() float64 { return float64(dot(a, b) & 1023) })
}
