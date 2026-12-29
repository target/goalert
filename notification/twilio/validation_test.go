package twilio

import (
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/target/goalert/config"
)

func TestValidateRequest(t *testing.T) {
	const (
		reqURL     = "https://goalert.example.com/api/v2/twilio/call?type=alert"
		authToken  = "auth-token"
		signingKey = "PSK_signing-key"
	)

	form := url.Values{
		"CallSid":    {"0a059168-ead0-41af-9d1f-343dae832527"},
		"CallStatus": {"ringing"},
		"To":         {"+17635550100"},
	}
	sign := func(key string) string { return string(Signature(key, reqURL, form)) }

	check := func(name, altToken, header, sig string, valid bool) {
		t.Helper()
		t.Run(name, func(t *testing.T) {
			t.Helper()
			var cfg config.Config
			cfg.Twilio.AuthToken = authToken
			cfg.Twilio.AlternateAuthToken = altToken

			req := httptest.NewRequest(http.MethodPost, reqURL, strings.NewReader(form.Encode()))
			req = req.WithContext(cfg.Context(req.Context()))
			req.Header.Set("Content-Type", "application/x-www-form-urlencoded")
			if header != "" {
				req.Header.Set(header, sig)
			}

			err := validateRequest(req)
			if valid {
				assert.NoError(t, err)
			} else {
				assert.Error(t, err)
			}
		})
	}

	check("Twilio", "", "X-Twilio-Signature", sign(authToken), true)
	check("Twilio alternate token", signingKey, "X-Twilio-Signature", sign(signingKey), true)
	check("Twilio wrong token", signingKey, "X-Twilio-Signature", sign("wrong"), false)
	check("SignalWire signing key", signingKey, "X-SignalWire-Signature", sign(signingKey), true)
	check("SignalWire signing key not configured", "", "X-SignalWire-Signature", sign(signingKey), false)
	check("SignalWire wrong key", signingKey, "X-SignalWire-Signature", sign("wrong"), false)
	check("no signature", signingKey, "", "", false)
	check("empty SignalWire signature", signingKey, "X-SignalWire-Signature", "", false)
}

func TestValidSID(t *testing.T) {
	check := func(sid string, valid bool) {
		t.Helper()
		var exp string
		if valid {
			exp = sid
		}
		assert.Equal(t, exp, validSID(sid), "validSID(%q)", sid)
	}

	check("CA0123456789abcdef0123456789abcdef", true)
	check("SM0123456789abcdef0123456789abcdef", true)
	check("0a059168-ead0-41af-9d1f-343dae832527", true)

	check("", false)
	check("CA0123456789abcdef0123456789abcde", false)
	check("MG0123456789abcdef0123456789abcdef", false)
	check("CA0a059168-ead0-41af-9d1f-343dae832527", false)
	check("0a059168ead041af9d1f343dae832527", false)
	check("0a059168-ead0-41af-9d1f-343dae83252g", false)
	check("0a059168-ead0-41af-9d1f-343dae832527\n", false)
}
