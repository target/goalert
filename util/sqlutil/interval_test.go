package sqlutil

import (
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestIntervalToDuration(t *testing.T) {
	check := func(name string, i Interval, exp time.Duration) {
		t.Helper()
		t.Run(name, func(t *testing.T) {
			dur, err := IntervalToDuration(i)
			require.NoError(t, err)
			assert.Equal(t, exp, dur)
		})
	}

	check("zero", Interval{Valid: true}, 0)
	check("micro", IntervalMicro(90*time.Second), 90*time.Second)
	check("days", Interval{Days: 2, Valid: true}, 48*time.Hour)
	check("months", Interval{Months: 1, Valid: true}, 30*24*time.Hour)
	check("mixed", Interval{Months: 1, Days: 1, Microseconds: int64(time.Hour / time.Microsecond), Valid: true}, 31*24*time.Hour+time.Hour)
	check("negative", Interval{Days: -1, Microseconds: int64(time.Hour / time.Microsecond), Valid: true}, -23*time.Hour)

	t.Run("null", func(t *testing.T) {
		_, err := IntervalToDuration(Interval{})
		assert.Error(t, err)
	})
}
