package main

import (
	"fmt"
	"os"
	"strconv"
	"time"
)

func axpy(x, y []float64, k, c float64) {
	for i := range x {
		y[i] = x[i]*k + c
	}
}

func bench(n int) {
	m := n >> 3
	d := fillBytes(m, 3)
	x, y := make([]float64, m), make([]float64, m)
	for i := 0; i < m; i++ {
		x[i] = float64(d[i]) / 7
	}
	axpy(x, y, 1.5, 0.25)
	s := 0.0
	for i := 0; i < m; i++ {
		s += y[i]
	}
	fmt.Println("axpy_f64", n, num(s), num(y[0]), num(y[m-1]))
	timeit("time", n, n, func() float64 { axpy(x, y, 1.5, 0.25); return y[m>>1] })
}
