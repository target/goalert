package sqlutil

import (
	"errors"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
)

type Interval = pgtype.Interval

// IntervalMicro returns a new Interval with the given duration in microseconds.
func IntervalMicro(dur time.Duration) Interval {
	return pgtype.Interval{Microseconds: int64(dur / time.Microsecond), Valid: true}
}

// IntervalToDuration converts an Interval to a time.Duration, treating a day as 24 hours and a month as 30 days.
// It returns an error for a NULL interval.
func IntervalToDuration(i Interval) (time.Duration, error) {
	if !i.Valid {
		return 0, errors.New("cannot convert NULL interval to duration")
	}

	return time.Duration(i.Months)*30*24*time.Hour +
		time.Duration(i.Days)*24*time.Hour +
		time.Duration(i.Microseconds)*time.Microsecond, nil
}
