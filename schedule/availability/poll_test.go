package availability

import (
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestNormalizeShifts(t *testing.T) {
	now := time.Date(2030, 1, 1, 0, 0, 0, 0, time.UTC)
	day := func(n int) time.Time { return now.AddDate(0, 0, n) }

	t.Run("valid", func(t *testing.T) {
		res, err := normalizeShifts([]Shift{
			{Start: day(1).Add(30 * time.Second), End: day(8)},
			{Start: day(8), End: day(15).Add(time.Second)},
		}, now)
		require.NoError(t, err)
		require.Len(t, res, 2)
		assert.Equal(t, day(1), res[0].Start, "start is truncated to the minute")
		assert.Equal(t, day(15), res[1].End, "end is truncated to the minute")
	})

	t.Run("empty", func(t *testing.T) {
		_, err := normalizeShifts(nil, now)
		assert.Error(t, err)
	})

	t.Run("too many", func(t *testing.T) {
		shifts := make([]Shift, MaxShifts+1)
		for i := range shifts {
			shifts[i] = Shift{Start: day(i), End: day(i + 1)}
		}
		_, err := normalizeShifts(shifts, now)
		assert.Error(t, err)
	})

	t.Run("end before start", func(t *testing.T) {
		_, err := normalizeShifts([]Shift{{Start: day(2), End: day(1)}}, now)
		assert.ErrorContains(t, err, "Shifts[0].End")
	})

	t.Run("gap between shifts", func(t *testing.T) {
		_, err := normalizeShifts([]Shift{
			{Start: day(1), End: day(2)},
			{Start: day(3), End: day(4)},
		}, now)
		assert.ErrorContains(t, err, "Shifts[1].Start")
	})

	t.Run("overlapping shifts", func(t *testing.T) {
		_, err := normalizeShifts([]Shift{
			{Start: day(1), End: day(3)},
			{Start: day(2), End: day(4)},
		}, now)
		assert.ErrorContains(t, err, "Shifts[1].Start")
	})

	t.Run("entirely in the past", func(t *testing.T) {
		_, err := normalizeShifts([]Shift{{Start: day(-2), End: day(-1)}}, now)
		assert.ErrorContains(t, err, "future")
	})
}

func TestValidateAssignments(t *testing.T) {
	shifts := []Shift{{ID: uuid.New()}, {ID: uuid.New()}}
	userA, userB := uuid.New(), uuid.New()

	t.Run("valid, any order", func(t *testing.T) {
		res, err := validateAssignments(shifts, []Assignment{
			{ShiftID: shifts[1].ID, UserID: userB},
			{ShiftID: shifts[0].ID, UserID: userA},
		})
		require.NoError(t, err)
		assert.Equal(t, []uuid.UUID{userA, userB}, res)
	})

	t.Run("same user for every shift", func(t *testing.T) {
		res, err := validateAssignments(shifts, []Assignment{
			{ShiftID: shifts[0].ID, UserID: userA},
			{ShiftID: shifts[1].ID, UserID: userA},
		})
		require.NoError(t, err)
		assert.Equal(t, []uuid.UUID{userA, userA}, res)
	})

	t.Run("missing shift", func(t *testing.T) {
		_, err := validateAssignments(shifts, []Assignment{{ShiftID: shifts[0].ID, UserID: userA}})
		assert.ErrorContains(t, err, "every shift must be assigned")
	})

	t.Run("duplicate shift", func(t *testing.T) {
		_, err := validateAssignments(shifts, []Assignment{
			{ShiftID: shifts[0].ID, UserID: userA},
			{ShiftID: shifts[0].ID, UserID: userB},
		})
		assert.ErrorContains(t, err, "more than once")
	})

	t.Run("unknown shift", func(t *testing.T) {
		_, err := validateAssignments(shifts, []Assignment{
			{ShiftID: shifts[0].ID, UserID: userA},
			{ShiftID: shifts[1].ID, UserID: userB},
			{ShiftID: uuid.New(), UserID: userB},
		})
		assert.ErrorContains(t, err, "not part of this poll")
	})
}

func TestDedupIDs(t *testing.T) {
	a, b := uuid.New(), uuid.New()
	assert.Equal(t, []uuid.UUID{a, b}, dedupIDs([]uuid.UUID{a, b, a, b}))
	assert.Empty(t, dedupIDs(nil))
}
