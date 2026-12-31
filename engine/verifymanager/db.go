package verifymanager

import (
	"context"
	"database/sql"

	"github.com/target/goalert/engine/processinglock"
)

// DB will manage verification codes.
type DB struct {
	lock *processinglock.Lock
}

// Name returns the name of the module.
func (db *DB) Name() string { return "Engine.VerificationManager" }

// NewDB will create a new DB instance.
func NewDB(ctx context.Context, db *sql.DB) (*DB, error) {
	lock, err := processinglock.NewLock(ctx, db, processinglock.Config{
		Type:    processinglock.TypeVerify,
		Version: 2,
	})
	if err != nil {
		return nil, err
	}
	return &DB{lock: lock}, nil
}
