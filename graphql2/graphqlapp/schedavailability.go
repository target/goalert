package graphqlapp

import (
	"context"
	"database/sql"

	"github.com/google/uuid"
	"github.com/target/goalert/graphql2"
	"github.com/target/goalert/permission"
	"github.com/target/goalert/schedule"
	"github.com/target/goalert/schedule/availability"
	"github.com/target/goalert/user"
	"github.com/target/goalert/validation"
)

type (
	ScheduleAvailabilityPoll     App
	ScheduleAvailabilityShift    App
	ScheduleAvailabilityResponse App
)

func (a *App) ScheduleAvailabilityPoll() graphql2.ScheduleAvailabilityPollResolver {
	return (*ScheduleAvailabilityPoll)(a)
}

func (a *App) ScheduleAvailabilityShift() graphql2.ScheduleAvailabilityShiftResolver {
	return (*ScheduleAvailabilityShift)(a)
}

func (a *App) ScheduleAvailabilityResponse() graphql2.ScheduleAvailabilityResponseResolver {
	return (*ScheduleAvailabilityResponse)(a)
}

func (p *ScheduleAvailabilityPoll) CreatedBy(ctx context.Context, raw *availability.Poll) (*user.User, error) {
	if !raw.CreatedBy.Valid {
		return nil, nil
	}
	return (*App)(p).FindOneUser(ctx, raw.CreatedBy.UUID.String())
}

func (s *ScheduleAvailabilityShift) AssignedUserID(ctx context.Context, raw *availability.Shift) (*string, error) {
	if !raw.AssignedUserID.Valid {
		return nil, nil
	}
	id := raw.AssignedUserID.UUID.String()
	return &id, nil
}

func (s *ScheduleAvailabilityShift) AssignedUser(ctx context.Context, raw *availability.Shift) (*user.User, error) {
	if !raw.AssignedUserID.Valid {
		return nil, nil
	}
	return (*App)(s).FindOneUser(ctx, raw.AssignedUserID.UUID.String())
}

func (r *ScheduleAvailabilityResponse) User(ctx context.Context, raw *availability.Response) (*user.User, error) {
	return (*App)(r).FindOneUser(ctx, raw.UserID.String())
}

func (s *Schedule) AvailabilityPolls(ctx context.Context, raw *schedule.Schedule) ([]availability.Poll, error) {
	id, err := parseUUID("ScheduleID", raw.ID)
	if err != nil {
		return nil, err
	}
	return s.AvailabilityStore.FindAllBySchedule(ctx, nil, id)
}

func (q *Query) ScheduleAvailabilityPoll(ctx context.Context, id string) (*availability.Poll, error) {
	pollID, err := parseUUID("ID", id)
	if err != nil {
		return nil, err
	}
	return q.AvailabilityStore.FindOne(ctx, nil, pollID)
}

func parseUUIDs(fname string, ids []string) ([]uuid.UUID, error) {
	result := make([]uuid.UUID, len(ids))
	for i, id := range ids {
		parsed, err := parseUUID(fname, id)
		if err != nil {
			return nil, err
		}
		result[i] = parsed
	}
	return result, nil
}

func (m *Mutation) CreateScheduleAvailabilityPoll(ctx context.Context, input graphql2.CreateScheduleAvailabilityPollInput) (*availability.Poll, error) {
	schedID, err := parseUUID("ScheduleID", input.ScheduleID)
	if err != nil {
		return nil, err
	}
	userIDs, err := parseUUIDs("UserIDs", input.UserIDs)
	if err != nil {
		return nil, err
	}

	opts := availability.CreateOpts{
		ScheduleID: schedID,
		UserIDs:    userIDs,
		RespondBy:  input.RespondBy,
		Shifts:     make([]availability.Shift, len(input.Shifts)),
	}
	if input.Note != nil {
		opts.Note = *input.Note
	}
	for i, s := range input.Shifts {
		opts.Shifts[i] = availability.Shift{Start: s.Start, End: s.End}
	}

	var poll *availability.Poll
	err = withContextTx(ctx, m.DB, func(ctx context.Context, tx *sql.Tx) error {
		id, err := m.AvailabilityStore.Create(ctx, tx, opts)
		if err != nil {
			return err
		}

		poll, err = m.AvailabilityStore.FindOne(ctx, tx, id)
		return err
	})
	if err != nil {
		return nil, err
	}

	return poll, nil
}

func (m *Mutation) SetScheduleAvailabilityResponse(ctx context.Context, input graphql2.SetScheduleAvailabilityResponseInput) (bool, error) {
	pollID, err := parseUUID("PollID", input.PollID)
	if err != nil {
		return false, err
	}
	shiftIDs, err := parseUUIDs("AvailableShiftIDs", input.AvailableShiftIDs)
	if err != nil {
		return false, err
	}

	rawUserID := permission.UserID(ctx)
	if input.UserID != nil {
		rawUserID = *input.UserID
	}
	if rawUserID == "" {
		return false, validation.NewFieldError("UserID", "is required")
	}
	userID, err := parseUUID("UserID", rawUserID)
	if err != nil {
		return false, err
	}

	var comment string
	if input.Comment != nil {
		comment = *input.Comment
	}

	err = withContextTx(ctx, m.DB, func(ctx context.Context, tx *sql.Tx) error {
		return m.AvailabilityStore.SetResponse(ctx, tx, pollID, userID, shiftIDs, comment)
	})

	return err == nil, err
}

func (m *Mutation) CloseScheduleAvailabilityPoll(ctx context.Context, id string) (bool, error) {
	pollID, err := parseUUID("ID", id)
	if err != nil {
		return false, err
	}

	err = m.AvailabilityStore.Close(ctx, nil, pollID)
	return err == nil, err
}

func (m *Mutation) DeleteScheduleAvailabilityPoll(ctx context.Context, id string) (bool, error) {
	pollID, err := parseUUID("ID", id)
	if err != nil {
		return false, err
	}

	err = m.AvailabilityStore.Delete(ctx, nil, pollID)
	return err == nil, err
}

func (m *Mutation) ApplyScheduleAvailabilityPoll(ctx context.Context, input graphql2.ApplyScheduleAvailabilityPollInput) (bool, error) {
	pollID, err := parseUUID("PollID", input.PollID)
	if err != nil {
		return false, err
	}

	assignments := make([]availability.Assignment, len(input.Assignments))
	for i, a := range input.Assignments {
		assignments[i].ShiftID, err = parseUUID("Assignments.ShiftID", a.ShiftID)
		if err != nil {
			return false, err
		}
		assignments[i].UserID, err = parseUUID("Assignments.UserID", a.UserID)
		if err != nil {
			return false, err
		}
	}

	err = withContextTx(ctx, m.DB, func(ctx context.Context, tx *sql.Tx) error {
		return m.AvailabilityStore.Apply(ctx, tx, pollID, assignments)
	})

	return err == nil, err
}
