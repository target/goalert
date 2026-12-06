package actiongroup

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"sort"
	"strings"
	"time"

	"github.com/target/goalert/config"
	"github.com/target/goalert/notification"
	"github.com/target/goalert/notification/nfydest"
)

// Sender posts a Common Data Schema payload to one Azure Action Group. The
// action group is named by config, read per message.
type Sender struct {
	Client *http.Client
}

// NewSender returns a Sender for the action group named by config.
func NewSender(client *http.Client) *Sender {
	return &Sender{Client: client}
}

var _ nfydest.MessageSender = &Sender{}

// commonData is the Azure Monitor "common data" schema an action group accepts
// from any receiver, so GoAlert does not need a per-alert-type registration.
type commonData struct {
	SchemaID      string     `json:"schemaId"`
	Severity      int        `json:"severity,omitempty"`
	AzureEnv      string     `json:"azureEnvironment,omitempty"`
	AppID         string     `json:"appId,omitempty"`
	AlertRule     string     `json:"alertRule,omitempty"`
	Summary       string     `json:"summary,omitempty"`
	Description   string     `json:"description,omitempty"`
	SeverityValue string     `json:"severityValue,omitempty"`
	MonitorSvc    string     `json:"monitorService,omitempty"`
	Properties    properties `json:"properties,omitempty"`
	Fields        []field    `json:"fields,omitempty"`
}

type properties struct {
	AlertContext object `json:"alertContext,omitempty"`
}

type object struct {
	AlertID string `json:"alertID,omitempty"`
}

type field struct {
	Name  string `json:"name"`
	Value string `json:"value"`
}

const schemaID = "AzureMonitorCommonData"

func (s *Sender) url(cfg config.Config) string {
	var b strings.Builder
	b.WriteString("https://management.azure.com/subscriptions/")
	b.WriteString(url.PathEscape(cfg.ActionGroup.SubscriptionID))
	b.WriteString("/resourceGroups/")
	b.WriteString(url.PathEscape(cfg.ActionGroup.ResourceGroup))
	b.WriteString("/providers/microsoft.insights/actionGroups/")
	b.WriteString(url.PathEscape(cfg.ActionGroup.Name))
	b.WriteString("/webhooks?api-version=2024-03-01")

	return b.String()
}

// SendMessage POSTs the notification to Azure. Azure answers 202 for a
// received payload, and any other 2xx counts as sent.
func (s *Sender) SendMessage(ctx context.Context, msg notification.Message) (*notification.SentMessage, error) {
	cfg := config.FromContext(ctx)
	if cfg.ActionGroup.Name == "" || cfg.ActionGroup.ResourceGroup == "" || cfg.ActionGroup.SubscriptionID == "" {
		return &notification.SentMessage{
			State:        notification.StateFailedPerm,
			StateDetails: "action group is not configured",
		}, nil
	}

	var cd commonData
	switch m := msg.(type) {
	case notification.Test:
		cd = commonData{
			SchemaID:    schemaID,
			AlertRule:   "Test",
			Summary:     cfg.ApplicationName() + ": Test Message",
			Description: "This is a test message from " + cfg.ApplicationName() + ".",
			MonitorSvc:  "GoAlert",
		}
	case notification.Verification:
		cd = commonData{
			SchemaID:    schemaID,
			AlertRule:   "Verification",
			Summary:     cfg.ApplicationName() + ": Verification Message",
			Description: "This is your contact method verification code: " + m.Code,
			MonitorSvc:  "GoAlert",
			Fields: []field{
				{Name: "Code", Value: m.Code},
				{Name: "GoAlert URL", Value: cfg.CallbackURL("/user")},
			},
		}
	case notification.Alert:
		cd = commonData{
			SchemaID:    schemaID,
			AlertRule:   m.ServiceName,
			Summary:     fmt.Sprintf("Alert #%d: %s", m.AlertID, m.Summary),
			Description: m.Details,
			MonitorSvc:  "GoAlert",
			Properties:  properties{AlertContext: object{AlertID: fmt.Sprint(m.AlertID)}},
			Fields:      append(summaryFields(m.ServiceName, m.Summary), metaFields(m.Meta)...),
		}
	case notification.AlertBundle:
		cd = commonData{
			SchemaID:    schemaID,
			AlertRule:   m.ServiceName,
			Summary:     fmt.Sprintf("Service %s has %d unacknowledged alerts", m.ServiceName, m.Count),
			Description: fmt.Sprintf("The service %s has %d unacknowledged alerts.", m.ServiceName, m.Count),
			MonitorSvc:  "GoAlert",
			Fields: []field{
				{Name: "Count", Value: fmt.Sprint(m.Count)},
				{Name: "GoAlert URL", Value: cfg.CallbackURL(fmt.Sprintf("/services/%s/alerts", m.ServiceID))},
			},
		}
	case notification.AlertStatus:
		cd = commonData{
			SchemaID:    schemaID,
			AlertRule:   m.ServiceName,
			Summary:     fmt.Sprintf("Alert #%d: %s", m.AlertID, m.LogEntry),
			Description: m.Details,
			MonitorSvc:  "GoAlert",
			Properties:  properties{AlertContext: object{AlertID: fmt.Sprint(m.AlertID)}},
			Fields:      metaFields(m.Meta),
		}
	case notification.ScheduleOnCallUsers:
		var names []string
		for _, u := range m.Users {
			names = append(names, u.Name)
		}
		cd = commonData{
			SchemaID:    schemaID,
			AlertRule:   m.ScheduleName,
			Summary:     fmt.Sprintf("On-call for %s", m.ScheduleName),
			Description: strings.Join(names, ", "),
			MonitorSvc:  "GoAlert",
			Fields: []field{
				{Name: "Schedule", Value: m.ScheduleName},
				{Name: "GoAlert URL", Value: m.ScheduleURL},
			},
		}
	default:
		return nil, fmt.Errorf("message type '%T' not supported", m)
	}

	data, err := json.Marshal(cd)
	if err != nil {
		return nil, err
	}

	ctx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()

	req, err := http.NewRequestWithContext(ctx, "POST", s.url(cfg), bytes.NewReader(data))
	if err != nil {
		return nil, err
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := s.Client.Do(req)
	if err != nil {
		var uerr *url.Error
		if errors.As(err, &uerr) && errors.Is(uerr.Err, context.DeadlineExceeded) {
			// Azure may have taken the payload before the reply was lost.
			return &notification.SentMessage{State: notification.StateSending}, nil
		}

		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode/100 == 2 {
		return &notification.SentMessage{State: notification.StateSent}, nil
	}

	state := notification.StateFailedPerm
	if resp.StatusCode == http.StatusTooManyRequests || resp.StatusCode/100 == 5 {
		state = notification.StateFailedTemp
	}

	return &notification.SentMessage{
		State:        state,
		StateDetails: resp.Status,
	}, nil
}

func summaryFields(serviceName, summary string) []field {
	out := make([]field, 0, 2)
	if serviceName != "" {
		out = append(out, field{Name: "Service", Value: serviceName})
	}
	if summary != "" {
		out = append(out, field{Name: "Summary", Value: summary})
	}

	return out
}

func metaFields(meta map[string]string) []field {
	if len(meta) == 0 {
		return nil
	}

	keys := make([]string, 0, len(meta))
	for k := range meta {
		keys = append(keys, k)
	}
	sort.Strings(keys)

	out := make([]field, 0, len(keys))
	for _, k := range keys {
		out = append(out, field{Name: k, Value: meta[k]})
	}

	return out
}
