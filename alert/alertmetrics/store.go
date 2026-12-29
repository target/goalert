package alertmetrics

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"github.com/target/goalert/gadb"
	"github.com/target/goalert/permission"
	"github.com/target/goalert/util/sqlutil"
)

type Store struct {
	db *sql.DB
}

func NewStore(ctx context.Context, db *sql.DB) (*Store, error) {
	return &Store{db: db}, nil
}

type Metric struct {
	ID          int
	TimeToAck   time.Duration
	TimeToClose time.Duration
	ClosedAt    time.Time
	Escalated   bool
}

const (
	microsecondsPerDay   = 24 * 60 * 60 * 1000000
	microsecondsPerMonth = 30 * microsecondsPerDay
)

// intervalToDuration converts a Postgres interval to a time.Duration, treating a month as 30 days.
// It returns an error for a NULL interval.
func intervalToDuration(i sqlutil.Interval) (time.Duration, error) {
	if !i.Valid {
		return 0, errors.New("cannot assign NULL interval to duration")
	}

	us := int64(i.Months)*microsecondsPerMonth + int64(i.Days)*microsecondsPerDay + i.Microseconds
	return time.Duration(us) * time.Microsecond, nil
}

func (s *Store) FindMetrics(ctx context.Context, alertIDs []int) ([]Metric, error) {
	err := permission.LimitCheckAny(ctx, permission.User)
	if err != nil {
		return nil, err
	}

	ids := make([]int64, len(alertIDs))
	for i, id := range alertIDs {
		ids[i] = int64(id)
	}

	rows, err := gadb.New(s.db).AlertMetrics_FindMetrics(ctx, ids)
	if err != nil {
		return nil, fmt.Errorf("query: %w", err)
	}

	var metrics []Metric
	for _, row := range rows {
		m := Metric{
			ID:        int(row.AlertID),
			Escalated: row.Escalated,
			ClosedAt:  row.ClosedAt,
		}
		m.TimeToAck, err = intervalToDuration(row.TimeToAck)
		if err != nil {
			return nil, fmt.Errorf("assigning metric: %w", err)
		}
		m.TimeToClose, err = intervalToDuration(row.TimeToClose)
		if err != nil {
			return nil, fmt.Errorf("assigning metric: %w", err)
		}

		metrics = append(metrics, m)
	}

	return metrics, nil
}
