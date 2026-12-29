package engine

import (
	"context"
	"database/sql"

	"github.com/target/goalert/gadb"
	"github.com/target/goalert/validation/validate"

	"github.com/google/uuid"
)

type backend struct {
	db *sql.DB

	clientID string
}

func newBackend(db *sql.DB) (*backend, error) {
	return &backend{
		db:       db,
		clientID: uuid.New().String(),
	}, nil
}

func (b *backend) FindOne(ctx context.Context, id string) (*callback, error) {
	err := validate.UUID("CallbackID", id)
	if err != nil {
		return nil, err
	}
	msgID, err := uuid.Parse(id)
	if err != nil {
		return nil, err
	}

	row, err := gadb.New(b.db).EngineFindCallback(ctx, msgID)
	if err != nil {
		return nil, err
	}

	c := callback{
		ID:              row.ID.String(),
		AlertID:         int(row.AlertID.Int64),
		ContactMethodID: row.ContactMethodID.UUID,
		CreatedAt:       row.CreatedAt,
	}
	if row.ServiceID.Valid {
		c.ServiceID = row.ServiceID.UUID.String()
	}
	return &c, nil
}
