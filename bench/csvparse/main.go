// String parsing (hand-written CSV): first build a CSV text up to a dozen MB, then scan it character by character:
// commas split columns, newlines split rows, hand-written number parsing (no strconv), then aggregate.
// strings.Split isn't used here; what's measured is the commonly-taken character-by-character scanning path.
package main

import (
	"fmt"
	"strconv"
	"strings"
)

func main() {
	const CHUNK_ROWS = 200
	const COLS = 6

	rowsText := make([]string, 0, CHUNK_ROWS)
	seed := 7
	for r := 0; r < CHUNK_ROWS; r++ {
		fields := make([]string, 0, COLS)
		for c := 0; c < COLS; c++ {
			seed = (seed * 48271) % 2147483647
			fields = append(fields, strconv.Itoa(seed%10000))
		}
		rowsText = append(rowsText, strings.Join(fields, ","))
	}
	chunk := strings.Join(rowsText, "\n") + "\n"
	text := strings.Repeat(chunk, 15000)
	length := len(text)

	rows := 0
	fields := 0
	sum := 0
	num := 0
	neg := 0
	firstCol := 0
	checksum := 0
	for i := 0; i < length; i++ {
		c := int(text[i])
		if c == 44 {
			// ','
			if neg == 1 {
				sum = (sum - num) % 1000000007
			} else {
				sum = (sum + num) % 1000000007
			}
			fields++
			num = 0
			neg = 0
		} else if c == 10 {
			// '\n'
			if neg == 1 {
				sum = (sum - num) % 1000000007
			} else {
				sum = (sum + num) % 1000000007
			}
			fields++
			if firstCol == 0 {
				firstCol = num
			}
			checksum = (checksum + firstCol) % 1000000007
			rows++
			num = 0
			neg = 0
			firstCol = 0
		} else if c == 45 {
			// '-'
			neg = 1
		} else {
			num = num*10 + (c - 48)
		}
	}

	fmt.Println("csvparse", rows, fields, sum, checksum, length, len(chunk))
}
