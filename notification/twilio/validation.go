package twilio

import (
	"crypto/hmac"
	"net/http"
	"regexp"

	"github.com/target/goalert/config"
	"github.com/target/goalert/util/log"

	"github.com/pkg/errors"
)

func validateRequest(req *http.Request) error {
	if req.Method == "POST" {
		if err := req.ParseForm(); err != nil {
			return errors.New("unable to parse form input")
		}
	}
	ctx := req.Context()
	cfg := config.FromContext(ctx)

	header := "X-Twilio-Signature"
	sig := req.Header.Get(header)
	if sig == "" {
		// SignalWire's Compatibility API uses the same scheme under its own header.
		header = "X-SignalWire-Signature"
		sig = req.Header.Get(header)
	}
	if sig == "" {
		return errors.New("missing X-Twilio-Signature")
	}

	calcSig := Signature(cfg.Twilio.AuthToken, config.RequestURL(req), req.PostForm)
	if !hmac.Equal([]byte(sig), calcSig) {
		if cfg.Twilio.AlternateAuthToken == "" {
			return errors.Errorf("invalid %s", header)
		}

		calcSig = Signature(cfg.Twilio.AlternateAuthToken, config.RequestURL(req), req.PostForm)
		if !hmac.Equal([]byte(sig), calcSig) {
			return errors.Errorf("invalid %s", header)
		}
	}

	return nil
}

// WrapValidation will wrap an http.Handler to do request signature checking.
func WrapValidation(h http.Handler, c Config) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, req *http.Request) {
		ctx := req.Context()

		err := validateRequest(req)
		if err != nil {
			log.Log(ctx, err)
			http.Error(w, http.StatusText(http.StatusBadRequest), http.StatusBadRequest)
			return
		}

		h.ServeHTTP(w, req)
	})
}

var (
	numRx = regexp.MustCompile(`^\+\d{1,15}$`)

	// sidRx matches Twilio call and message SIDs, and the UUIDs SignalWire uses for both.
	sidRx = regexp.MustCompile(`^((CA|SM)[\da-f]{32}|[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12})$`)
)

func validPhone(n string) string {
	if !numRx.MatchString(n) {
		return ""
	}

	return n
}

func validSID(n string) string {
	if !sidRx.MatchString(n) {
		return ""
	}

	return n
}
