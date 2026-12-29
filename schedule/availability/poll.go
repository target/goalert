// Package availability implements schedule availability polls: a way to ask users
// which upcoming shifts they can cover and then assign those shifts on the schedule.
package availability

import (
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/target/goalert/validation"
	"github.com/target/goalert/validation/validate"
)

const (
	// MaxShifts is the maximum number of shifts a single poll may contain.
	MaxShifts = 60

	// MaxUsers is the maximum number of users that can be asked in a single poll.
	MaxUsers = 200

	// MaxPollsPerSchedule is the maximum number of polls (open or closed) kept for a single schedule.
	MaxPollsPerSchedule = 50

	// MaxNoteLen is the maximum length of a poll note.
	MaxNoteLen = 500

	// MaxCommentLen is the maximum length of a comment left with a response.
	MaxCommentLen = 255
)

// A Poll asks a set of users which of a set of shifts they are able to cover.
type Poll struct {
	ID         uuid.UUID
	ScheduleID uuid.UUID

	// Note is an optional message from the creator, shown to the users being asked.
	Note string

	// RespondBy is an optional time users are asked to respond by.
	//
	// It is informational, responses are accepted until the poll is closed.
	RespondBy *time.Time

	CreatedBy uuid.NullUUID
	CreatedAt time.Time

	// ClosedAt is set once the poll no longer accepts responses.
	ClosedAt *time.Time

	// AppliedAt is set once the poll has been applied to the schedule.
	AppliedAt *time.Time

	Shifts    []Shift
	Responses []Response
}

// IsOpen returns true if the poll is still accepting responses.
func (p Poll) IsOpen() bool { return p.ClosedAt == nil }

// A Shift is a single block of time being asked about.
type Shift struct {
	ID         uuid.UUID
	Start, End time.Time

	// AssignedUserID is the user chosen for the shift when the poll was applied.
	AssignedUserID uuid.NullUUID
}

// A Response is the answer of a single user to a poll.
type Response struct {
	PollID uuid.UUID
	UserID uuid.UUID

	// RespondedAt is nil until the user has answered.
	RespondedAt *time.Time
	Comment     string

	// AvailableShiftIDs are the shifts the user said they are able to cover.
	AvailableShiftIDs []uuid.UUID
}

// An Assignment pairs a shift with the user chosen to cover it.
type Assignment struct {
	ShiftID uuid.UUID
	UserID  uuid.UUID
}

// CreateOpts are the options for creating a new poll.
type CreateOpts struct {
	ScheduleID uuid.UUID

	// Shifts must be in order and back-to-back (each shift starts when the previous one ends).
	Shifts []Shift

	// UserIDs are the users to ask. If empty, all users assigned to the schedule are asked.
	UserIDs []uuid.UUID

	RespondBy *time.Time
	Note      string
}

// normalizeShifts will validate the provided shifts, returning a copy with times truncated to the minute.
func normalizeShifts(shifts []Shift, now time.Time) ([]Shift, error) {
	err := validate.Len("Shifts", shifts, 1, MaxShifts)
	if err != nil {
		return nil, err
	}

	result := make([]Shift, len(shifts))
	for i, s := range shifts {
		s.Start = s.Start.Truncate(time.Minute)
		s.End = s.End.Truncate(time.Minute)
		if !s.End.After(s.Start) {
			return nil, validation.NewFieldError(fmt.Sprintf("Shifts[%d].End", i), "must be after the start time")
		}
		if i > 0 && !s.Start.Equal(result[i-1].End) {
			return nil, validation.NewFieldError(fmt.Sprintf("Shifts[%d].Start", i), "must be the same as the end time of the previous shift")
		}
		result[i] = s
	}

	if !result[len(result)-1].End.After(now) {
		return nil, validation.NewFieldError(fmt.Sprintf("Shifts[%d].End", len(result)-1), "must be in the future")
	}

	return result, nil
}

// dedupIDs returns ids without duplicates, preserving order.
func dedupIDs(ids []uuid.UUID) []uuid.UUID {
	seen := make(map[uuid.UUID]struct{}, len(ids))
	result := make([]uuid.UUID, 0, len(ids))
	for _, id := range ids {
		if _, ok := seen[id]; ok {
			continue
		}
		seen[id] = struct{}{}
		result = append(result, id)
	}
	return result
}

// validateAssignments checks that every shift is assigned exactly once, returning the user for each shift (in shift order).
func validateAssignments(shifts []Shift, assignments []Assignment) ([]uuid.UUID, error) {
	byShift := make(map[uuid.UUID]uuid.UUID, len(assignments))
	for i, a := range assignments {
		if _, ok := byShift[a.ShiftID]; ok {
			return nil, validation.NewFieldError(fmt.Sprintf("Assignments[%d].ShiftID", i), "shift is assigned more than once")
		}
		byShift[a.ShiftID] = a.UserID
	}

	result := make([]uuid.UUID, len(shifts))
	for i, s := range shifts {
		userID, ok := byShift[s.ID]
		if !ok {
			return nil, validation.NewFieldError("Assignments", fmt.Sprintf("every shift must be assigned (missing shift starting %s)", s.Start.Format(time.RFC3339)))
		}
		result[i] = userID
		delete(byShift, s.ID)
	}
	if len(byShift) > 0 {
		return nil, validation.NewFieldError("Assignments", "contains a shift that is not part of this poll")
	}

	return result, nil
}
