// Package eventhub receives alerts from an Azure Event Hub.
//
// Each event's body is the alert, and its partition key names the service the
// alert belongs to. It is the same shape the generic webhook takes
// (genericapi), just arriving over a bus instead of HTTP.
package eventhub

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"github.com/target/goalert/alert"
	"github.com/target/goalert/permission"
	"github.com/target/goalert/retry"
	"github.com/target/goalert/service"
	"github.com/target/goalert/util/log"
	"github.com/target/goalert/validation/validate"
)

// Config contains the values needed to receive events.
type Config struct {
	AlertStore   *alert.Store
	ServiceStore *service.Store
}

// Handler turns one event into an alert.
type Handler struct {
	c Config

	// svcIDs caches partition key -> service ID, since the same partition
	// always carries the same service.
	svcIDs map[string]string
}

// NewHandler creates a Handler. cfg.AlertStore and cfg.ServiceStore must be set.
func NewHandler(c Config) (*Handler, error) {
	if c.AlertStore == nil {
		return nil, errors.New("eventhub: nil AlertStore")
	}
	if c.ServiceStore == nil {
		return nil, errors.New("eventhub: nil ServiceStore")
	}
	return &Handler{c: c, svcIDs: map[string]string{}}, nil
}

// HandleEvent creates or closes an alert for one event. partitionKey names
// the service, and body is either JSON (`{"summary": ..., "details": ...,
// "action": "close", "dedup": ..., "meta": {...}}`) or plain text, which
// becomes the summary.
func (h *Handler) HandleEvent(ctx context.Context, partitionKey string, body []byte) error {
	svcID, err := h.serviceID(ctx, partitionKey)
	if err != nil {
		return err
	}

	summary, details, action, dedup, meta := decode(body)

	status := alert.StatusTriggered
	if strings.EqualFold(action, "close") {
		status = alert.StatusClosed
	}

	a := &alert.Alert{
		Summary:   validate.SanitizeText(summary, alert.MaxSummaryLength),
		Details:   validate.SanitizeText(details, alert.MaxDetailsLength),
		Source:    alert.SourceEventHub,
		ServiceID: svcID,
		Dedup:     alert.NewUserDedup(dedup),
		Status:    status,
	}

	log.Debugf(ctx, "EventHub event: service %s summary %q", svcID, a.Summary)

	return retry.DoTemporaryError(func(int) error {
		_, _, err := h.c.AlertStore.CreateOrUpdateWithMeta(ctx, a, meta)
		return err
	}, retry.Log(ctx), retry.Limit(10), retry.FibBackoff(time.Second))
}

// serviceID resolves a partition key to a service ID. The key is the service
// ID, or the service's name. Lookups are cached, and a key that resolves to
// nothing is retried on the next event (a service may be created later).
func (h *Handler) serviceID(ctx context.Context, key string) (string, error) {
	key = strings.TrimSpace(key)
	if key == "" {
		return "", errors.New("eventhub: empty partition key; set it to a service ID or name")
	}

	if id, ok := h.svcIDs[key]; ok {
		return id, nil
	}

	// look up as a service ID first
	if _, err := validate.ParseUUID("ServiceID", key); err == nil {
		svc, err := h.c.ServiceStore.FindOne(ctx, key)
		switch {
		case err == nil:
			h.svcIDs[key] = svc.ID
			return svc.ID, nil
		case !errors.Is(err, sql.ErrNoRows):
			return "", err
		}
	}

	// then as a service name
	svcs, err := h.c.ServiceStore.Search(ctx, &service.SearchOptions{Search: key})
	if err != nil {
		return "", err
	}
	for _, svc := range svcs {
		if strings.EqualFold(svc.Name, key) {
			h.svcIDs[key] = svc.ID
			return svc.ID, nil
		}
	}
	if len(svcs) == 1 {
		// an unambiguous partial match
		h.svcIDs[key] = svcs[0].ID
		return svcs[0].ID, nil
	}
	if len(svcs) == 0 {
		return "", errors.New("eventhub: no service for partition key " + key)
	}
	return "", errors.New("eventhub: ambiguous service name " + key + "; use the service ID as the partition key")
}

// decode splits an event body into alert fields. JSON bodies are decoded with
// the same field names the generic API uses; anything else is the summary.
func decode(body []byte) (summary, details, action, dedup string, meta map[string]string) {
	body = bytes.TrimSpace(body)
	if len(body) == 0 {
		return "", "", "", "", nil
	}

	if body[0] == '{' {
		var b struct {
			Summary, Details, Action, Dedup *string
			Meta                            map[string]string
		}
		if err := json.Unmarshal(body, &b); err == nil {
			if b.Summary != nil {
				summary = *b.Summary
			}
			if b.Details != nil {
				details = *b.Details
			}
			if b.Action != nil {
				action = *b.Action
			}
			if b.Dedup != nil {
				dedup = *b.Dedup
			}
			meta = b.Meta
			return summary, details, action, dedup, meta
		}
	}

	return string(body), "", "", "", nil
}

// SystemContext returns a context that may create alerts on any service.
func SystemContext(ctx context.Context, name string) context.Context {
	return permission.SystemContext(ctx, name)
}
