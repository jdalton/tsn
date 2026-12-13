// Go reference for sys/json/main.ts (same output byte for byte).
package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"os"
)

type Meta struct {
	Score float64 `json:"score"`
	Group string  `json:"group"`
}
type Item struct {
	ID     float64  `json:"id"`
	Name   string   `json:"name"`
	Tags   []string `json:"tags"`
	Price  float64  `json:"price"`
	Active bool     `json:"active"`
	Meta   Meta     `json:"meta"`
}

func main() {
	path := "data.json"
	if len(os.Args) > 1 {
		path = os.Args[1]
	}
	raw, err := os.ReadFile(path)
	if err != nil {
		panic(err)
	}
	text := string(raw)
	utf16len := 0
	for _, r := range text {
		if r >= 0x10000 {
			utf16len += 2
		} else {
			utf16len++
		}
	}
	total := 0.0
	outLen := 0
	for round := 0; round < 3; round++ {
		var data []Item
		if err := json.Unmarshal([]byte(text), &data); err != nil {
			panic(err)
		}
		active, tagChars, scoreSum := 0, 0, 0.0
		for _, it := range data {
			if it.Active {
				active++
			}
			for _, t := range it.Tags {
				for _, r := range t {
					if r >= 0x10000 {
						tagChars += 2
					} else {
						tagChars++
					}
				}
			}
			scoreSum += it.Meta.Score
		}
		total += float64(active+tagChars) + scoreSum
		sb, err := marshalNoEscape(data)
		if err != nil {
			panic(err)
		}
		n := 0
		for _, r := range string(sb) {
			if r >= 0x10000 {
				n += 2
			} else {
				n++
			}
		}
		outLen += n
		if round == 0 {
			fmt.Println("items", len(data), "active", active, "tagChars", tagChars, "scoreSum", int64(scoreSum))
		}
	}
	fmt.Println("total", int64(total), "stringified", outLen, "same", outLen == utf16len*3)
}

// marshalNoEscape is json.Marshal without HTML escaping (JSON.stringify does not escape <, >, &).
func marshalNoEscape(v any) ([]byte, error) {
	var b bytes.Buffer
	enc := json.NewEncoder(&b)
	enc.SetEscapeHTML(false)
	if err := enc.Encode(v); err != nil {
		return nil, err
	}
	return bytes.TrimSuffix(b.Bytes(), []byte("\n")), nil
}
