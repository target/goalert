package availability

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/target/goalert/gadb"
	"github.com/target/goalert/permission"
	"github.com/target/goalert/schedule"
	"github.com/target/goalert/util/sqlutil"
	"github.com/target/goalert/validation"
	"github.com/target/goalert/validation/validate"
)

// Store manages schedule availability polls.
type Store struct {
	db    *sql.DB
	sched *schedule.Store
}

// NewStore creates a new Store.
func NewStore(ctx context.Context, db *sql.DB, sched *schedule.Store) (*Store, error) {
	return &Store{db: db, sched: sched}, nil
}

// withTx runs fn with tx, starting (and committing) a new transaction if tx is nil.
func (s *Store) withTx(ctx context.Context, tx *sql.Tx, fn func(tx *sql.Tx, db *gadb.Queries) error) error {
	if tx != nil {
		return fn(tx, gadb.New(tx))
	}

	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer sqlutil.Rollback(ctx, "availability: rollback", tx)

	err = fn(tx, gadb.New(tx))
	if err != nil {
		return err
	}

	return tx.Commit()
}

func (s *Store) queries(tx *sql.Tx) *gadb.Queries {
	if tx != nil {
		return gadb.New(tx)
	}
	return gadb.New(s.db)
}

func nullTimePtr(t sql.NullTime) *time.Time {
	if !t.Valid {
		return nil
	}
	return &t.Time
}

func pollFromRow(row gadb.ScheduleAvailabilityPoll) Poll {
	return Poll{
		ID:         row.ID,
		ScheduleID: row.ScheduleID,
		Note:       row.Note,
		RespondBy:  nullTimePtr(row.RespondBy),
		CreatedBy:  row.CreatedBy,
		CreatedAt:  row.CreatedAt,
		ClosedAt:   nullTimePtr(row.ClosedAt),
		AppliedAt:  nullTimePtr(row.AppliedAt),
	}
}

// load will populate the shifts and responses of the provided polls.
func (s *Store) load(ctx context.Context, db *gadb.Queries, polls []Poll) error {
	if len(polls) == 0 {
		return nil
	}

	ids := make([]uuid.UUID, len(polls))
	byID := make(map[uuid.UUID]*Poll, len(polls))
	for i := range polls {
		ids[i] = polls[i].ID
		byID[polls[i].ID] = &polls[i]
	}

	shifts, err := db.SchedAvailShiftFindManyByPolls(ctx, ids)
	if err != nil {
		return fmt.Errorf("lookup shifts: %w", err)
	}
	for _, row := range shifts {
		p := byID[row.PollID]
		p.Shifts = append(p.Shifts, Shift{
			ID:             row.ID,
			Start:          row.StartTime,
			End:            row.EndTime,
			AssignedUserID: row.AssignedUserID,
		})
	}

	responses, err := db.SchedAvailResponseFindManyByPolls(ctx, ids)
	if err != nil {
		return fmt.Errorf("lookup responses: %w", err)
	}
	for _, row := range responses {
		p := byID[row.PollID]
		p.Responses = append(p.Responses, Response{
			PollID:            row.PollID,
			UserID:            row.UserID,
			RespondedAt:       nullTimePtr(row.RespondedAt),
			Comment:           row.Comment,
			AvailableShiftIDs: row.AvailableShiftIds,
		})
	}

	return nil
}

// Create will create a new poll, returning its ID.
func (s *Store) Create(ctx context.Context, tx *sql.Tx, opts CreateOpts) (uuid.UUID, error) {
	err := permission.LimitCheckAny(ctx, permission.User)
	if err != nil {
		return uuid.Nil, err
	}

	shifts, err := normalizeShifts(opts.Shifts, time.Now())
	if err != nil {
		return uuid.Nil, err
	}
	userIDs := dedupIDs(opts.UserIDs)
	err = validate.Many(
		validate.Text("Note", opts.Note, 0, MaxNoteLen),
		validate.Len("UserIDs", userIDs, 0, MaxUsers),
	)
	if err != nil {
		return uuid.Nil, err
	}

	var respondBy sql.NullTime
	if opts.RespondBy != nil {
		respondBy = sql.NullTime{Time: opts.RespondBy.Truncate(time.Minute), Valid: true}
	}

	var id uuid.UUID
	err = s.withTx(ctx, tx, func(tx *sql.Tx, db *gadb.Queries) error {
		count, err := db.SchedAvailPollCountBySchedule(ctx, opts.ScheduleID)
		if err != nil {
			return fmt.Errorf("count polls: %w", err)
		}
		if count >= MaxPollsPerSchedule {
			return validation.NewGenericError(fmt.Sprintf("schedule already has the maximum number of availability polls (%d), delete an old one first", MaxPollsPerSchedule))
		}

		if len(userIDs) == 0 {
			// default to everyone assigned to the schedule
			userIDs, err = db.SchedAvailScheduleUserIDs(ctx, opts.ScheduleID)
			if err != nil {
				return fmt.Errorf("lookup schedule users: %w", err)
			}
			if len(userIDs) == 0 {
				return validation.NewFieldError("UserIDs", "no users are assigned to this schedule, select the users to ask")
			}
			if len(userIDs) > MaxUsers {
				return validation.NewFieldError("UserIDs", fmt.Sprintf("schedule has more than %d users assigned, select the users to ask", MaxUsers))
			}
		} else {
			existing, err := db.SchedAvailExistingUserIDs(ctx, userIDs)
			if err != nil {
				return fmt.Errorf("lookup users: %w", err)
			}
			if len(existing) != len(userIDs) {
				return validation.NewFieldError("UserIDs", "contains a user that does not exist")
			}
		}

		id, err = db.SchedAvailPollCreate(ctx, gadb.SchedAvailPollCreateParams{
			ScheduleID: opts.ScheduleID,
			Note:       opts.Note,
			RespondBy:  respondBy,
			CreatedBy:  permission.UserNullUUID(ctx),
		})
		if err != nil {
			return fmt.Errorf("create poll: %w", err)
		}

		for _, shift := range shifts {
			err = db.SchedAvailShiftCreate(ctx, gadb.SchedAvailShiftCreateParams{
				PollID:    id,
				StartTime: shift.Start,
				EndTime:   shift.End,
			})
			if err != nil {
				return fmt.Errorf("create shift: %w", err)
			}
		}

		err = db.SchedAvailResponseCreateMany(ctx, gadb.SchedAvailResponseCreateManyParams{
			PollID:  id,
			UserIds: userIDs,
		})
		if err != nil {
			return fmt.Errorf("add users: %w", err)
		}

		return nil
	})
	if err != nil {
		return uuid.Nil, err
	}

	return id, nil
}

// FindOne returns a single poll, including its shifts and responses.
func (s *Store) FindOne(ctx context.Context, tx *sql.Tx, id uuid.UUID) (*Poll, error) {
	err := permission.LimitCheckAny(ctx, permission.User)
	if err != nil {
		return nil, err
	}

	db := s.queries(tx)
	row, err := db.SchedAvailPollFindOne(ctx, id)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}

	polls := []Poll{pollFromRow(row)}
	err = s.load(ctx, db, polls)
	if err != nil {
		return nil, err
	}

	return &polls[0], nil
}

// FindAllBySchedule returns all polls for a schedule, newest first.
func (s *Store) FindAllBySchedule(ctx context.Context, tx *sql.Tx, scheduleID uuid.UUID) ([]Poll, error) {
	err := permission.LimitCheckAny(ctx, permission.User)
	if err != nil {
		return nil, err
	}

	db := s.queries(tx)
	rows, err := db.SchedAvailPollFindManyBySchedule(ctx, scheduleID)
	if err != nil {
		return nil, err
	}

	polls := make([]Poll, len(rows))
	for i, row := range rows {
		polls[i] = pollFromRow(row)
	}
	err = s.load(ctx, db, polls)
	if err != nil {
		return nil, err
	}

	return polls, nil
}

// lockPoll will lock and return the poll (with shifts and responses) for the duration of the transaction.
func (s *Store) lockPoll(ctx context.Context, db *gadb.Queries, id uuid.UUID) (*Poll, error) {
	row, err := db.SchedAvailPollFindOneForUpdate(ctx, id)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, validation.NewFieldError("PollID", "availability poll not found")
	}
	if err != nil {
		return nil, err
	}

	polls := []Poll{pollFromRow(row)}
	err = s.load(ctx, db, polls)
	if err != nil {
		return nil, err
	}

	return &polls[0], nil
}

// SetResponse records the shifts the user is able to cover.
//
// Users may only set their own response, admins may set the response of any user.
func (s *Store) SetResponse(ctx context.Context, tx *sql.Tx, pollID, userID uuid.UUID, availableShiftIDs []uuid.UUID, comment string) error {
	err := permission.LimitCheckAny(ctx, permission.Admin, permission.MatchUser(userID.String()))
	if err != nil {
		return err
	}

	availableShiftIDs = dedupIDs(availableShiftIDs)
	err = validate.Many(
		validate.Text("Comment", comment, 0, MaxCommentLen),
		validate.Len("AvailableShiftIDs", availableShiftIDs, 0, MaxShifts),
	)
	if err != nil {
		return err
	}

	return s.withTx(ctx, tx, func(tx *sql.Tx, db *gadb.Queries) error {
		poll, err := s.lockPoll(ctx, db, pollID)
		if err != nil {
			return err
		}
		if !poll.IsOpen() {
			return validation.NewGenericError("availability poll is closed")
		}

		valid := make(map[uuid.UUID]struct{}, len(poll.Shifts))
		for _, shift := range poll.Shifts {
			valid[shift.ID] = struct{}{}
		}
		for i, id := range availableShiftIDs {
			if _, ok := valid[id]; !ok {
				return validation.NewFieldError(fmt.Sprintf("AvailableShiftIDs[%d]", i), "shift is not part of this poll")
			}
		}

		count, err := db.SchedAvailResponseSet(ctx, gadb.SchedAvailResponseSetParams{
			PollID:            pollID,
			UserID:            userID,
			Comment:           comment,
			AvailableShiftIds: availableShiftIDs,
		})
		if err != nil {
			return fmt.Errorf("set response: %w", err)
		}
		if count == 0 {
			return validation.NewFieldError("UserID", "user was not asked in this poll")
		}

		return nil
	})
}

// Close will stop the poll from accepting responses, without changing the schedule.
func (s *Store) Close(ctx context.Context, tx *sql.Tx, pollID uuid.UUID) error {
	err := permission.LimitCheckAny(ctx, permission.User)
	if err != nil {
		return err
	}

	return s.queries(tx).SchedAvailPollClose(ctx, pollID)
}

// Delete will remove the poll and all of its responses. The schedule is not changed.
func (s *Store) Delete(ctx context.Context, tx *sql.Tx, pollID uuid.UUID) error {
	err := permission.LimitCheckAny(ctx, permission.User)
	if err != nil {
		return err
	}

	return s.queries(tx).SchedAvailPollDelete(ctx, pollID)
}

// Apply will assign every shift of the poll to a user by creating a temporary schedule
// covering the shifts, and then close the poll.
//
// Any existing temporary schedule within the time range of the poll is replaced.
func (s *Store) Apply(ctx context.Context, tx *sql.Tx, pollID uuid.UUID, assignments []Assignment) error {
	err := permission.LimitCheckAny(ctx, permission.User)
	if err != nil {
		return err
	}

	err = validate.Len("Assignments", assignments, 1, MaxShifts)
	if err != nil {
		return err
	}

	return s.withTx(ctx, tx, func(tx *sql.Tx, db *gadb.Queries) error {
		poll, err := s.lockPoll(ctx, db, pollID)
		if err != nil {
			return err
		}
		if poll.AppliedAt != nil {
			return validation.NewGenericError("availability poll was already applied")
		}
		if !poll.IsOpen() {
			return validation.NewGenericError("availability poll is closed")
		}

		userIDs, err := validateAssignments(poll.Shifts, assignments)
		if err != nil {
			return err
		}

		temp := schedule.TemporarySchedule{
			Start:  poll.Shifts[0].Start,
			End:    poll.Shifts[len(poll.Shifts)-1].End,
			Shifts: make([]schedule.FixedShift, len(poll.Shifts)),
		}
		for i, shift := range poll.Shifts {
			temp.Shifts[i] = schedule.FixedShift{
				Start:  shift.Start,
				End:    shift.End,
				UserID: userIDs[i].String(),
			}
		}

		err = s.sched.SetTemporarySchedule(ctx, tx, poll.ScheduleID, temp)
		if err != nil {
			return err
		}

		for i, shift := range poll.Shifts {
			err = db.SchedAvailShiftSetAssigned(ctx, gadb.SchedAvailShiftSetAssignedParams{
				ID:             shift.ID,
				PollID:         poll.ID,
				AssignedUserID: uuid.NullUUID{UUID: userIDs[i], Valid: true},
			})
			if err != nil {
				return fmt.Errorf("record assignment: %w", err)
			}
		}

		err = db.SchedAvailPollSetApplied(ctx, poll.ID)
		if err != nil {
			return fmt.Errorf("mark applied: %w", err)
		}

		return nil
	})
}
