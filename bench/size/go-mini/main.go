// Size reference for examples/mini-agent/main.ts: the same program shape in Go (streaming SSE chat client over HTTP/HTTPS,
// JSON messages, a tool-call loop with read_file / write_file / list_dir / bash, interactive line mode, Ctrl-C handling).
// Only used to compare executable size (bench/size/measure.sh); its output is not checked against the TypeScript version.
package main

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"flag"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"os/signal"
	"path/filepath"
	"regexp"
	"strings"
	"time"
)

type ToolCall struct {
	ID       string `json:"id"`
	Type     string `json:"type"`
	Function struct {
		Name      string `json:"name"`
		Arguments string `json:"arguments"`
	} `json:"function"`
}
type Message struct {
	Role       string     `json:"role"`
	Content    *string    `json:"content"`
	ToolCalls  []ToolCall `json:"tool_calls,omitempty"`
	ToolCallID string     `json:"tool_call_id,omitempty"`
}
type Chunk struct {
	Choices []struct {
		Delta struct {
			Content   *string `json:"content"`
			ToolCalls []struct {
				Index    int    `json:"index"`
				ID       string `json:"id"`
				Function struct {
					Name      string `json:"name"`
					Arguments string `json:"arguments"`
				} `json:"function"`
			} `json:"tool_calls"`
		} `json:"delta"`
		FinishReason *string `json:"finish_reason"`
	} `json:"choices"`
	Usage *struct {
		Prompt     int `json:"prompt_tokens"`
		Completion int `json:"completion_tokens"`
	} `json:"usage"`
}

var trailing = regexp.MustCompile(`/+$`)

func str(s string) *string { return &s }

func truncate(t string, max int) string {
	if len(t) <= max {
		return t
	}
	return t[:max] + fmt.Sprintf("\n... (%d more characters)", len(t)-max)
}

func runTool(cwd, name, args string) string {
	var a map[string]any
	if err := json.Unmarshal([]byte(args), &a); err != nil {
		return "error: bad arguments: " + err.Error()
	}
	s := func(k string) string { v, _ := a[k].(string); return v }
	switch name {
	case "read_file":
		b, err := os.ReadFile(filepath.Join(cwd, s("path")))
		if err != nil {
			return "error: " + err.Error()
		}
		return truncate(string(b), 20000)
	case "write_file":
		p := filepath.Join(cwd, s("path"))
		os.MkdirAll(filepath.Dir(p), 0o755)
		if err := os.WriteFile(p, []byte(s("content")), 0o644); err != nil {
			return "error: " + err.Error()
		}
		return fmt.Sprintf("wrote %d bytes", len(s("content")))
	case "list_dir":
		es, err := os.ReadDir(filepath.Join(cwd, s("path")))
		if err != nil {
			return "error: " + err.Error()
		}
		var out []string
		for _, e := range es {
			n := e.Name()
			if e.IsDir() {
				n += "/"
			}
			out = append(out, n)
		}
		return strings.Join(out, "\n")
	case "bash":
		ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
		defer cancel()
		c := exec.CommandContext(ctx, "bash", "-c", s("command"))
		c.Dir = cwd
		b, err := c.CombinedOutput()
		r := truncate(string(b), 20000)
		if err != nil {
			r += "\n" + err.Error()
		}
		return r
	}
	return "error: unknown tool " + name
}

func turn(ctx context.Context, base, key, model string, msgs []Message) (Message, error) {
	body, _ := json.Marshal(map[string]any{"model": model, "messages": msgs, "stream": true,
		"stream_options": map[string]bool{"include_usage": true}})
	req, _ := http.NewRequestWithContext(ctx, "POST", trailing.ReplaceAllString(base, "")+"/chat/completions", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+key)
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		return Message{}, err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return Message{}, fmt.Errorf("HTTP %d", res.StatusCode)
	}
	var text strings.Builder
	var calls []ToolCall
	sc := bufio.NewScanner(res.Body)
	for sc.Scan() {
		line := sc.Text()
		if !strings.HasPrefix(line, "data:") {
			continue
		}
		d := strings.TrimSpace(line[5:])
		if d == "[DONE]" {
			break
		}
		var ch Chunk
		if json.Unmarshal([]byte(d), &ch) != nil {
			continue
		}
		for _, c := range ch.Choices {
			if c.Delta.Content != nil {
				fmt.Print(*c.Delta.Content)
				text.WriteString(*c.Delta.Content)
			}
			for _, tc := range c.Delta.ToolCalls {
				for len(calls) <= tc.Index {
					calls = append(calls, ToolCall{Type: "function"})
				}
				if tc.ID != "" {
					calls[tc.Index].ID = tc.ID
				}
				calls[tc.Index].Function.Name += tc.Function.Name
				calls[tc.Index].Function.Arguments += tc.Function.Arguments
			}
		}
	}
	return Message{Role: "assistant", Content: str(text.String()), ToolCalls: calls}, sc.Err()
}

func main() {
	prompt := flag.String("p", "", "prompt")
	model := flag.String("model", os.Getenv("MINI_MODEL"), "model")
	base := flag.String("base-url", "https://api.openai.com/v1", "base url")
	maxTurns := flag.Int("max-turns", 20, "max turns")
	flag.Parse()
	key := os.Getenv("MINI_API_KEY")
	if key == "" {
		key = os.Getenv("OPENAI_API_KEY")
	}
	cwd, _ := os.Getwd()
	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt)
	defer cancel()
	msgs := []Message{{Role: "system", Content: str("You are a coding assistant.")}}
	ask := func(q string) int {
		msgs = append(msgs, Message{Role: "user", Content: str(q)})
		for i := 0; i < *maxTurns; i++ {
			m, err := turn(ctx, *base, key, *model, msgs)
			if err != nil {
				fmt.Fprintln(os.Stderr, "error:", err)
				return 1
			}
			msgs = append(msgs, m)
			if len(m.ToolCalls) == 0 {
				fmt.Println()
				return 0
			}
			for _, tc := range m.ToolCalls {
				msgs = append(msgs, Message{Role: "tool", ToolCallID: tc.ID, Content: str(runTool(cwd, tc.Function.Name, tc.Function.Arguments))})
			}
		}
		return 2
	}
	if *prompt != "" {
		os.Exit(ask(*prompt))
	}
	in := bufio.NewScanner(os.Stdin)
	for fmt.Print("> "); in.Scan(); fmt.Print("> ") {
		q := strings.TrimSpace(in.Text())
		switch {
		case q == "":
		case q == "/exit":
			return
		case q == "/reset":
			msgs = msgs[:1]
		default:
			ask(q)
		}
	}
}
