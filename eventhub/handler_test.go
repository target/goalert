package eventhub

import (
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"github.com/target/goalert/alert"
)

func TestDecode(t *testing.T) {
	for _, tc := range []struct {
		name                         string
		body                         string
		summary, details, action, dd string
		meta                         map[string]string
	}{
		{name: "empty", body: "", summary: "", details: "", action: "", dd: ""},
		{name: "whitespace", body: "  \n ", summary: "", details: "", action: "", dd: ""},
		{name: "plain text", body: "  the database is down \n", summary: "the database is down", details: "", action: "", dd: ""},
		{name: "json", body: `{"summary": "s", "details": "d", "action": "close", "dedup": "k", "meta": {"a": "b"}}`, summary: "s", details: "d", action: "close", dd: "k", meta: map[string]string{"a": "b"}},
		{name: "json partial", body: `{"summary": "only summary"}`, summary: "only summary", details: "", action: "", dd: ""},
		{name: "json nulls", body: `{"summary": null, "details": null}`, summary: "", details: "", action: "", dd: ""},
		{name: "broken json is text", body: `{"summary": `, summary: `{"summary":`, details: "", action: "", dd: ""},
		{name: "json array is text", body: `["a"]`, summary: `["a"]`, details: "", action: "", dd: ""},
	} {
		t.Run(tc.name, func(t *testing.T) {
			s, d, a, dd, m := decode([]byte(tc.body))
			assert.Equal(t, tc.summary, s, "summary")
			assert.Equal(t, tc.details, d, "details")
			assert.Equal(t, tc.action, a, "action")
			assert.Equal(t, tc.dd, dd, "dedup")
			assert.Equal(t, tc.meta, m, "meta")
		})
	}
}

func TestNewHandler(t *testing.T) {
	_, err := NewHandler(Config{})
	require.Error(t, err, "missing stores")

	_, err = NewHandler(Config{AlertStore: &alert.Store{}})
	require.Error(t, err, "missing service store")
}
