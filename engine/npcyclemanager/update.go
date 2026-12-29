package npcyclemanager

import (
	"context"

	"github.com/pkg/errors"
	"github.com/target/goalert/alert/alertlog"
	"github.com/target/goalert/gadb"
	"github.com/target/goalert/permission"
	"github.com/target/goalert/util/log"
	"github.com/target/goalert/util/sqlutil"
)

// UpdateAll will update and cleanup all notification cycles.
func (db *DB) UpdateAll(ctx context.Context) error {
	err := db.update(ctx, true, nil)
	return err
}

// UpdateOneAlert will update and cleanup all notification cycles for the given alert.
func (db *DB) UpdateOneAlert(ctx context.Context, alertID int) error {
	ctx = log.WithField(ctx, "AlertID", alertID)
	return db.update(ctx, false, &alertID)
}

func (db *DB) update(ctx context.Context, all bool, alertID *int) error {
	err := permission.LimitCheckAny(ctx, permission.System)
	if err != nil {
		return err
	}
	log.Debugf(ctx, "Updating notification cycles.")

	tx, err := db.lock.BeginTx(ctx, nil)
	if err != nil {
		return errors.Wrap(err, "begin tx")
	}
	defer sqlutil.Rollback(ctx, "np cycle manager", tx)

	rows, err := gadb.New(tx).NPCycle_QueueMessages(ctx)
	if merr := sqlutil.MapError(err); merr != nil && merr.Code == "23503" && merr.ConstraintName == "outgoing_messages_contact_method_id_fkey" {
		// This can happen if a contact method is deleted after the notification policy cycle was created, but before the notification was sent.
		// Log a debug message, but otherwise ignore it, we'll try again on the next cycle.
		log.Debug(ctx, err)
		return nil
	}
	if err != nil {
		return errors.Wrap(err, "queue outgoing messages")
	}

	for _, row := range rows {
		logCtx := permission.UserSourceContext(ctx, row.UserID.String(), permission.RoleUser, &permission.SourceInfo{
			Type: permission.SourceTypeContactMethod,
			// no ID available, since notification couldn't be sent
		})
		err = db.log.LogTx(logCtx, tx, int(row.AlertID), alertlog.TypeNoNotificationSent, nil)
		if err != nil {
			return errors.Wrap(err, "log no notifications sent")
		}
	}

	return tx.Commit()
}
