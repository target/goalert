package verifymanager

import (
	"context"
	"database/sql"

	"github.com/target/goalert/gadb"
	"github.com/target/goalert/permission"
	"github.com/target/goalert/util/log"

	"github.com/pkg/errors"
)

// UpdateAll will insert all verification requests into outgoing_messages.
func (db *DB) UpdateAll(ctx context.Context) error {
	err := permission.LimitCheckAny(ctx, permission.System)
	if err != nil {
		return err
	}
	err = db.update(ctx)
	return err
}

func (db *DB) update(ctx context.Context) error {
	log.Debugf(ctx, "Processing verification messages.")

	err := db.lock.WithTx(ctx, func(ctx context.Context, tx *sql.Tx) error {
		return gadb.New(tx).VerifyMgr_CleanupExpired(ctx)
	})
	if err != nil {
		return errors.Wrap(err, "cleanup expired codes")
	}

	err = db.lock.WithTx(ctx, func(ctx context.Context, tx *sql.Tx) error {
		return gadb.New(tx).VerifyMgr_InsertMessages(ctx)
	})
	if err != nil {
		return errors.Wrap(err, "insert messages")
	}

	return nil
}
