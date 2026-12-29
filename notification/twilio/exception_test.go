package twilio

import (
	"encoding/json"
	"errors"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"github.com/target/goalert/notification"
)

func TestWrapStatusErr(t *testing.T) {
	notFound := &Exception{Status: 404, Code: 20404, Message: "The requested resource was not found"}
	err := wrapStatusErr(notFound)
	assert.ErrorIs(t, err, notification.ErrStatusNotFound)

	var e *Exception
	assert.True(t, errors.As(err, &e), "original exception should be preserved")
	assert.Equal(t, 20404, e.Code)

	other := &Exception{Status: 500, Code: 20500, Message: "Internal Server Error"}
	assert.NotErrorIs(t, wrapStatusErr(other), notification.ErrStatusNotFound)

	plain := errors.New("connection reset")
	assert.Equal(t, plain, wrapStatusErr(plain))
}

func TestException_UnmarshalJSON(t *testing.T) {
	check := func(name, data string, exp Exception) {
		t.Helper()
		t.Run(name, func(t *testing.T) {
			var e Exception
			require.NoError(t, json.Unmarshal([]byte(data), &e))
			assert.Equal(t, exp, e)
		})
	}

	exp := Exception{Status: 422, Message: "Invalid number", Code: 21211, MoreInfo: "https://example.com/21211"}
	check("numeric code", `{"status":422,"message":"Invalid number","code":21211,"more_info":"https://example.com/21211"}`, exp)
	check("string code", `{"status":422,"message":"Invalid number","code":"21211","more_info":"https://example.com/21211"}`, exp)
	check("no code", `{"status":500,"message":"failed"}`, Exception{Status: 500, Message: "failed"})
	check("null code", `{"status":500,"message":"failed","code":null}`, Exception{Status: 500, Message: "failed"})
	check("empty code", `{"status":500,"message":"failed","code":""}`, Exception{Status: 500, Message: "failed"})

	var e Exception
	assert.Error(t, json.Unmarshal([]byte(`{"code":"abc"}`), &e))
}
