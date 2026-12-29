package twilio

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strconv"

	"github.com/target/goalert/notification"
)

// Exception contains information on a Twilio error.
type Exception struct {
	Status   int
	Message  string
	Code     int
	MoreInfo string `json:"more_info"`
}

func (e Exception) Error() string {
	return fmt.Sprintf("%d: %s", e.Code, e.Message)
}

// UnmarshalJSON implements json.Unmarshaler. The code may be a number (Twilio) or a
// numeric string (SignalWire).
func (e *Exception) UnmarshalJSON(data []byte) error {
	type exception Exception
	v := struct {
		*exception
		Code any
	}{exception: (*exception)(e)}

	err := json.Unmarshal(data, &v)
	if err != nil {
		return err
	}

	switch code := v.Code.(type) {
	case nil:
		e.Code = 0
	case float64:
		e.Code = int(code)
	case string:
		if code == "" {
			e.Code = 0
			break
		}
		e.Code, err = strconv.Atoi(code)
		if err != nil {
			return fmt.Errorf("parse error code: %w", err)
		}
	default:
		return fmt.Errorf("unexpected type for error code: %T", code)
	}

	return nil
}

// wrapStatusErr will wrap a 404 Exception with notification.ErrStatusNotFound
// so callers can stop checking the status of resources that no longer exist
func wrapStatusErr(err error) error {
	var e *Exception
	if errors.As(err, &e) && e.Status == http.StatusNotFound {
		return fmt.Errorf("%w: %w", notification.ErrStatusNotFound, err)
	}

	return err
}
