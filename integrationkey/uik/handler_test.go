package uik

import (
	"context"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"

	"github.com/stretchr/testify/require"
	"github.com/target/goalert/config"
	"github.com/target/goalert/gadb"
	"github.com/target/goalert/util/privnet"
	"github.com/target/goalert/validation"
)

func newTestWebhookHandler(t *testing.T) *Handler {
	t.Helper()
	base, ok := http.DefaultTransport.(*http.Transport)
	require.True(t, ok)
	base = base.Clone()
	base.Proxy = nil // ensure requests to the test server are dialed directly
	return &Handler{hc: &http.Client{Transport: privnet.RoundTripper(base)}}
}

func newCountingServer(t *testing.T) (*httptest.Server, *atomic.Int32) {
	t.Helper()
	var hits atomic.Int32
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		hits.Add(1)
		w.WriteHeader(http.StatusOK)
	}))
	t.Cleanup(srv.Close)
	return srv, &hits
}

func webhookAction(url string) gadb.UIKActionV1 {
	return gadb.UIKActionV1{
		Dest:   gadb.NewDestV1("builtin-webhook", "webhook_url", url),
		Params: map[string]string{"body": `{"ok":true}`, "content-type": "application/json"},
	}
}

func ctxWithConfig(cfg config.Config) context.Context {
	return cfg.Context(context.Background())
}

func TestHandler_Webhook(t *testing.T) {
	t.Run("blocks private address when BlockPrivateAddresses is set", func(t *testing.T) {
		h := newTestWebhookHandler(t)
		srv, hits := newCountingServer(t)

		var cfg config.Config
		cfg.Webhook.Enable = true
		cfg.Webhook.BlockPrivateAddresses = true

		_, err := h.handleAction(ctxWithConfig(cfg), webhookAction(srv.URL))
		require.Error(t, err)
		require.True(t, validation.IsClientError(err), "expected client error, got: %v", err)
		require.Zero(t, hits.Load(), "request must not reach loopback server")
	})

	t.Run("rejects when webhooks are disabled", func(t *testing.T) {
		h := newTestWebhookHandler(t)
		srv, hits := newCountingServer(t)

		var cfg config.Config
		cfg.Webhook.Enable = false

		_, err := h.handleAction(ctxWithConfig(cfg), webhookAction(srv.URL))
		require.Error(t, err)
		require.Zero(t, hits.Load())
	})

	t.Run("rejects URL not in AllowedURLs", func(t *testing.T) {
		h := newTestWebhookHandler(t)
		srv, hits := newCountingServer(t)

		var cfg config.Config
		cfg.Webhook.Enable = true
		cfg.Webhook.AllowedURLs = []string{"https://hooks.example.com"}

		_, err := h.handleAction(ctxWithConfig(cfg), webhookAction(srv.URL))
		require.Error(t, err)
		require.Zero(t, hits.Load())
	})

	t.Run("does not reflect network error details", func(t *testing.T) {
		h := newTestWebhookHandler(t)
		srv, _ := newCountingServer(t)
		url := srv.URL
		srv.Close() // connection will be refused

		var cfg config.Config
		cfg.Webhook.Enable = true

		_, err := h.handleAction(ctxWithConfig(cfg), webhookAction(url))
		require.Error(t, err)
		require.NotContains(t, err.Error(), "refused")
		require.NotContains(t, err.Error(), "127.0.0.1")
	})

	t.Run("sends when allowed", func(t *testing.T) {
		h := newTestWebhookHandler(t)
		srv, hits := newCountingServer(t)

		var cfg config.Config
		cfg.Webhook.Enable = true
		cfg.Webhook.AllowedURLs = []string{srv.URL}

		_, err := h.handleAction(ctxWithConfig(cfg), webhookAction(srv.URL))
		require.NoError(t, err)
		require.EqualValues(t, 1, hits.Load())
	})
}
