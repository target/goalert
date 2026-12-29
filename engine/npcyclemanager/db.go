package npcyclemanager

import (
	"context"
	"database/sql"

	"github.com/target/goalert/alert/alertlog"
	"github.com/target/goalert/engine/processinglock"
)

// DB manages user notification cycles in Postgres.
//
// It handles queueing of notifications.
type DB struct {
	lock *processinglock.Lock

	log *alertlog.Store
}

// Name returns the name of the module.
func (db *DB) Name() string { return "Engine.NotificationCycleManager" }

// NewDB creates a new DB.
func NewDB(ctx context.Context, db *sql.DB, log *alertlog.Store) (*DB, error) {
	lock, err := processinglock.NewLock(ctx, db, processinglock.Config{
		Type:    processinglock.TypeNPCycle,
		Version: 2,
	})
	if err != nil {
		return nil, err
	}
	return &DB{
		log:  log,
		lock: lock,
	}, nil
}
