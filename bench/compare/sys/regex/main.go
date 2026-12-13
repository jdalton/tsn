// Go reference for sys/regex/main.ts (same output byte for byte; RE2 syntax is equivalent for these ASCII patterns).
package main

import (
	"fmt"
	"os"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

func main() {
	path := "log.txt"
	if len(os.Args) > 1 {
		path = os.Args[1]
	}
	raw, err := os.ReadFile(path)
	if err != nil {
		panic(err)
	}
	lines := strings.Split(string(raw), "\n")
	reLine := regexp.MustCompile(`^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2}) \[(\w+)\] (\S+) (.*)$`)
	reIP := regexp.MustCompile(`\b(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\b`)
	reEmail := regexp.MustCompile(`(?i)[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}`)
	reNum := regexp.MustCompile(`\d+`)
	levels := map[string]int{}
	ipSum, emails, parsed, redactedLen := 0, 0, 0, 0
	for _, line := range lines {
		m := reLine.FindStringSubmatch(line)
		if m == nil {
			continue
		}
		parsed++
		levels[m[7]]++
		msg := m[9]
		for _, ip := range reIP.FindAllStringSubmatch(msg, -1) {
			v, _ := strconv.Atoi(ip[4])
			ipSum += v
		}
		emails += len(reEmail.FindAllString(msg, -1))
		redactedLen += len(reNum.ReplaceAllString(reEmail.ReplaceAllString(msg, "<email>"), "#"))
	}
	keys := make([]string, 0, len(levels))
	for k := range levels {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	for _, k := range keys {
		fmt.Println(k, levels[k])
	}
	fmt.Println("parsed", parsed, "ipSum", ipSum, "emails", emails, "redactedLen", redactedLen)
}
