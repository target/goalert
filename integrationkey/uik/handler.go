package uik

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/expr-lang/expr/vm"
	"github.com/google/uuid"
	"github.com/target/goalert/alert"
	"github.com/target/goalert/config"
	"github.com/target/goalert/expflag"
	"github.com/target/goalert/gadb"
	"github.com/target/goalert/integrationkey"
	"github.com/target/goalert/permission"
	"github.com/target/goalert/util/errutil"
	"github.com/target/goalert/util/log"
	"github.com/target/goalert/util/privnet"
	"github.com/target/goalert/validation"
)

type Handler struct {
	intStore   *integrationkey.Store
	alertStore *alert.Store
	db         TxAble
	hc         *http.Client
}

type TxAble interface {
	gadb.DBTX
	BeginTx(ctx context.Context, opts *sql.TxOptions) (*sql.Tx, error)
}

func NewHandler(db TxAble, hc *http.Client, intStore *integrationkey.Store, aStore *alert.Store) *Handler {
	return &Handler{intStore: intStore, hc: hc, db: db, alertStore: aStore}
}

func (h *Handler) handleAction(ctx context.Context, act gadb.UIKActionV1) (inserted bool, err error) {
	var didInsertSignals bool
	switch act.Dest.Type {
	case "builtin-webhook":
		err := h.sendWebhook(ctx, act)
		if err != nil {
			return false, err
		}

	case "builtin-alert":
		status := alert.StatusTriggered
		if act.Param("close") == "true" {
			status = alert.StatusClosed
		}

		_, _, err := h.alertStore.CreateOrUpdate(ctx, &alert.Alert{
			ServiceID: permission.ServiceID(ctx),
			Summary:   act.Param("summary"),
			Details:   act.Param("details"),
			Source:    alert.SourceUniversal,
			Status:    status,
			Dedup:     alert.NewUserDedup(act.Param("dedup")),
		})
		if err != nil {
			return false, err
		}
	default:
		data, err := json.Marshal(act.Params)
		if err != nil {
			return false, err
		}

		err = gadb.New(h.db).IntKeyInsertSignalMessage(ctx, gadb.IntKeyInsertSignalMessageParams{
			DestID:    act.ChannelID,
			ServiceID: permission.ServiceNullUUID(ctx).UUID,
			Params:    data,
		})
		if err != nil {
			return false, err
		}
		didInsertSignals = true
	}

	return didInsertSignals, nil
}

// webhookTimeout is the maximum duration for an outbound UIK webhook request
const webhookTimeout = 3 * time.Second

// sendWebhook performs the outbound request for a builtin-webhook action,
// enforcing the same runtime policy as webhook notifications: webhooks must
// be enabled, the URL must match Webhook.AllowedURLs, and private/loopback
// destinations are rejected when Webhook.BlockPrivateAddresses is set
func (h *Handler) sendWebhook(ctx context.Context, act gadb.UIKActionV1) error {
	cfg := config.FromContext(ctx)
	if !cfg.Webhook.Enable {
		return validation.NewGenericError("webhooks are disabled")
	}

	webURL := act.Dest.Arg("webhook_url")
	if !cfg.ValidWebhookURL(webURL) {
		return validation.NewGenericError("invalid or not allowed webhook URL")
	}

	if cfg.Webhook.BlockPrivateAddresses {
		ctx = privnet.WithBlockPrivate(ctx)
	}

	ctx, cancel := context.WithTimeout(ctx, webhookTimeout)
	defer cancel()

	req, err := http.NewRequestWithContext(ctx, "POST", webURL, strings.NewReader(act.Param("body")))
	if err != nil {
		return validation.NewGenericError("invalid webhook URL")
	}
	req.Header.Set("Content-Type", act.Param("content-type"))

	resp, err := h.hc.Do(req)
	if errors.Is(err, privnet.ErrPrivateAddress) {
		return validation.NewGenericError("webhook destination address is not allowed by administrator")
	}
	if err != nil {
		log.Log(ctx, fmt.Errorf("uik webhook request: %w", err))
		return validation.NewGenericError("webhook request failed")
	}
	_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 64*1024))
	_ = resp.Body.Close()

	return nil
}

// EventNewSignals is an event that is triggered when new signals are generated for a service.
type EventNewSignals struct {
	ServiceID uuid.UUID
}

func (h *Handler) ServeHTTP(w http.ResponseWriter, req *http.Request) {
	ctx := req.Context()
	if !expflag.ContextHas(ctx, expflag.UnivKeys) {
		errutil.HTTPError(ctx, w, validation.NewGenericError("universal keys are disabled"))
		return
	}

	err := permission.LimitCheckAny(req.Context(), permission.Service)
	if errutil.HTTPError(ctx, w, err) {
		return
	}
	src := permission.Source(ctx)
	if src.Type != permission.SourceTypeUIK {
		// we don't want to allow regular API keys to be used here
		errutil.HTTPError(ctx, w, permission.Unauthorized())
		return
	}

	keyID, err := uuid.Parse(src.ID)
	if errutil.HTTPError(ctx, w, err) {
		return
	}
	data, err := io.ReadAll(req.Body)
	if errutil.HTTPError(ctx, w, err) {
		return
	}
	var body any
	err = json.Unmarshal(data, &body)
	if errutil.HTTPError(ctx, w, validation.WrapError(err)) {
		return
	}

	cfg, err := h.intStore.Config(ctx, h.db, keyID)
	if errutil.HTTPError(ctx, w, err) {
		return
	}

	// TODO: cache
	compiled, err := NewCompiledConfig(*cfg)
	if errutil.HTTPError(ctx, w, err) {
		return
	}

	q := req.URL.Query()
	query := make(map[string]string)
	for key := range q {
		query[key] = q.Get(key)
	}
	querya := map[string][]string(q)
	env := map[string]any{
		"sprintf": fmt.Sprintf,
		"req": map[string]any{
			"body":   body,
			"query":  query,
			"querya": querya,
			"ua":     req.UserAgent(),
			"ip":     req.RemoteAddr,
		},
	}

	var vm vm.VM
	actions, err := compiled.Run(&vm, env)
	if errutil.HTTPError(ctx, w, validation.WrapError(err)) {
		return
	}

	var insertedAny bool
	for _, act := range actions {
		inserted, err := h.handleAction(ctx, act)
		if errutil.HTTPError(ctx, w, err) {
			return
		}
		insertedAny = insertedAny || inserted
	}

	w.WriteHeader(http.StatusNoContent)
}
