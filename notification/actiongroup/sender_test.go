package actiongroup

import (
	"context"
	"io"
	"net/http"
	"strings"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"github.com/target/goalert/config"
	"github.com/target/goalert/notification"
	"github.com/target/goalert/notification/nfymsg"
)

func TestActionGroupName(t *testing.T) {
	s := &Sender{}
	for _, ok := range []string{"my-ag", "ab", "ag_1", "a.b", "A1"} {
		assert.NoError(t, s.ValidateField(context.Background(), FieldName, ok), ok)
	}
	for _, bad := range []string{"", "-a", "a-", "a b", "a$b"} {
		assert.Error(t, s.ValidateField(context.Background(), FieldName, bad), bad)
	}
	assert.Error(t, s.ValidateField(context.Background(), "nope", "a"))
}

func TestSenderSendMessage(t *testing.T) {
	cfg := config.Config{}
	cfg.ActionGroup.Enable = true
	cfg.ActionGroup.SubscriptionID = "sub"
	cfg.ActionGroup.ResourceGroup = "rg"
	cfg.ActionGroup.Name = "ag"
	cfg.General.PublicURL = "http://goalert.example.com"
	ctx := cfg.Context(context.Background())

	got := ""
	transport := roundTripFunc(func(req *http.Request) (*http.Response, error) {
		b, _ := io.ReadAll(req.Body)
		got = req.Method + " " + req.URL.String() + " " + string(b)
		return &http.Response{
			StatusCode: http.StatusAccepted,
			Body:       io.NopCloser(strings.NewReader("")),
		}, nil
	})
	newSender := func() *Sender { return &Sender{Client: &http.Client{Transport: transport}} }

	res, err := newSender().SendMessage(ctx, notification.Alert{
		Base:        nfymsg.Base{Dest: NewActionGroupDest("ag")},
		AlertID:     42,
		Summary:     "summary",
		ServiceName: "svc",
	})
	require.NoError(t, err)
	assert.Equal(t, notification.StateSent, res.State)
	assert.Contains(t, got, "POST https://management.azure.com/subscriptions/sub/resourceGroups/rg/providers/microsoft.insights/actionGroups/ag/webhooks?api-version=2024-03-01")
	assert.Contains(t, got, `"schemaId":"AzureMonitorCommonData"`)
	assert.Contains(t, got, "Alert #42: summary")

	// A server error retries; a 4xx does not.
	transport = roundTripFunc(func(req *http.Request) (*http.Response, error) {
		return &http.Response{StatusCode: 500, Body: io.NopCloser(strings.NewReader(""))}, nil
	})
	res, err = newSender().SendMessage(ctx, notification.Test{Base: nfymsg.Base{Dest: NewActionGroupDest("ag")}})
	require.NoError(t, err)
	assert.Equal(t, notification.StateFailedTemp, res.State)
}

type roundTripFunc func(*http.Request) (*http.Response, error)

func (f roundTripFunc) RoundTrip(req *http.Request) (*http.Response, error) { return f(req) }
