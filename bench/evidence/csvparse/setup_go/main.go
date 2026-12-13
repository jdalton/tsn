// The part of main.go that builds the string (up to len(text)), used to compare against tsn's v_setup_only.c.
package main

import (
	"fmt"
	"strconv"
	"strings"
)

func main() {
	rowsText := make([]string, 0, 200)
	seed := 7
	for r := 0; r < 200; r++ {
		fields := make([]string, 0, 6)
		for c := 0; c < 6; c++ {
			seed = (seed * 48271) % 2147483647
			fields = append(fields, strconv.Itoa(seed%10000))
		}
		rowsText = append(rowsText, strings.Join(fields, ","))
	}
	chunk := strings.Join(rowsText, "\n") + "\n"
	text := strings.Repeat(chunk, 15000)
	fmt.Println(len(text), len(chunk))
}
