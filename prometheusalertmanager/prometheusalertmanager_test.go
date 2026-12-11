package prometheus

import (
	"encoding/json"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestPostBodyDetails(t *testing.T) {
	check := func(name, body, expDetails string) {
		t.Helper()
		t.Run(name, func(t *testing.T) {
			var b postBody
			require.NoError(t, json.Unmarshal([]byte(body), &b))
			assert.Equal(t, expDetails, b.Details(""))
		})
	}

	check("details",
		`{"alerts":[{"annotations":{"summary":"sum","details":"det","description":"desc"}}]}`,
		"det\n\n")
	check("description",
		`{"alerts":[{"annotations":{"summary":"sum","description":"desc"}}]}`,
		"desc\n\n")
	check("summary only",
		`{"alerts":[{"annotations":{"summary":"sum"}}]}`,
		"sum\n\n")
	check("description with generator URL",
		`{"alerts":[{"annotations":{"description":"desc"},"generatorURL":"http://prom/graph"}]}`,
		"desc [View](http://prom/graph)\n\n")
	check("common details",
		`{"commonAnnotations":{"details":"det","description":"desc"},"alerts":[{"annotations":{"description":"a"}}]}`,
		"det\n\n")
	check("common description",
		`{"commonAnnotations":{"description":"desc"},"alerts":[{"annotations":{"description":"a"}},{"annotations":{"description":"b"}}]}`,
		"desc\n\n")
	check("per-alert description",
		`{"alerts":[{"annotations":{"description":"a"}},{"annotations":{"details":"b"}}]}`,
		"a\n\nb\n\n")
}
