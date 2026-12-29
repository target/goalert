package smoke

import (
	"encoding/json"
	"fmt"
	"testing"
	"time"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"github.com/target/goalert/expflag"
	"github.com/target/goalert/test/smoke/harness"
)

const schedAvailabilitySQL = `
	insert into users (id, name, email, role)
	values
		({{uuid "rule-user"}}, 'bob', 'bob@example.com', 'user'),
		({{uuid "rot-user"}}, 'joe', 'joe@example.com', 'user'),
		({{uuid "other-user"}}, 'sam', 'sam@example.com', 'user');

	insert into schedules (id, name, time_zone)
	values
		({{uuid "sched"}}, 'sched', 'UTC');

	insert into rotations (id, name, description, type, start_time, time_zone)
	values
		({{uuid "rot"}}, 'rot', 'rot', 'weekly', now(), 'UTC');

	insert into rotation_participants (id, rotation_id, user_id, position)
	values
		({{uuid ""}}, {{uuid "rot"}}, {{uuid "rot-user"}}, 0);

	insert into schedule_rules (id, schedule_id, sunday, monday, tuesday, wednesday, thursday, friday, saturday, start_time, end_time, tgt_user_id, tgt_rotation_id)
	values
		({{uuid ""}}, {{uuid "sched"}}, true, true, true, true, true, true, true, '00:00', '00:00', {{uuid "rule-user"}}, null),
		({{uuid ""}}, {{uuid "sched"}}, true, true, true, true, true, true, true, '00:00', '00:00', null, {{uuid "rot"}});
`

// TestSchedAvailability_FlagDisabled checks that availability polls are not reachable without the experimental flag.
func TestSchedAvailability_FlagDisabled(t *testing.T) {
	t.Parallel()

	h := harness.NewHarness(t, schedAvailabilitySQL, "schedule-availability-polls")
	defer h.Close()

	resp := h.GraphQLQueryT(t, fmt.Sprintf(`{schedule(id: "%s"){availabilityPolls{id}}}`, h.UUID("sched")))
	require.Len(t, resp.Errors, 1)
	assert.Contains(t, resp.Errors[0].Message, "experimental flag not enabled")
}

// TestSchedAvailability tests the full flow of an availability poll: ask, answer, then apply to the schedule.
func TestSchedAvailability(t *testing.T) {
	t.Parallel()

	h := harness.NewHarnessWithFlags(t, schedAvailabilitySQL, "schedule-availability-polls", expflag.FlagSet{expflag.SchedAvailability})
	defer h.Close()

	start := time.Now().Add(24 * time.Hour).Truncate(time.Hour).UTC()
	mid := start.AddDate(0, 0, 7)
	end := mid.AddDate(0, 0, 7)
	ts := func(t time.Time) string { return t.Format(time.RFC3339) }

	type poll struct {
		ID        string
		ClosedAt  *time.Time
		AppliedAt *time.Time
		Shifts    []struct {
			ID             string
			Start, End     time.Time
			AssignedUserID *string
		}
		Responses []struct {
			UserID            string
			RespondedAt       *time.Time
			Comment           string
			AvailableShiftIDs []string
		}
	}
	const pollFields = `id closedAt appliedAt shifts{id start end assignedUserID} responses{userID respondedAt comment availableShiftIDs}`

	// Ask: no user IDs provided, so everyone assigned to the schedule (directly or through a rotation) is asked.
	resp := h.GraphQLQueryT(t, fmt.Sprintf(`mutation{createScheduleAvailabilityPoll(input:{
		scheduleID: "%s",
		note: "holidays",
		shifts: [{start: "%s", end: "%s"}, {start: "%s", end: "%s"}]
	}){%s}}`, h.UUID("sched"), ts(start), ts(mid), ts(mid), ts(end), pollFields))
	require.Empty(t, resp.Errors)

	var created struct{ CreateScheduleAvailabilityPoll poll }
	require.NoError(t, json.Unmarshal(resp.Data, &created))
	p := created.CreateScheduleAvailabilityPoll
	require.Len(t, p.Shifts, 2)
	assert.True(t, p.Shifts[0].Start.Equal(start))
	assert.True(t, p.Shifts[1].End.Equal(end))
	require.Len(t, p.Responses, 2)
	assert.ElementsMatch(t, []string{h.UUID("rule-user"), h.UUID("rot-user")}, []string{p.Responses[0].UserID, p.Responses[1].UserID})
	assert.Nil(t, p.Responses[0].RespondedAt)

	// Shifts must be back-to-back.
	resp = h.GraphQLQueryT(t, fmt.Sprintf(`mutation{createScheduleAvailabilityPoll(input:{
		scheduleID: "%s",
		shifts: [{start: "%s", end: "%s"}, {start: "%s", end: "%s"}]
	}){id}}`, h.UUID("sched"), ts(start), ts(mid), ts(mid.Add(time.Hour)), ts(end)))
	require.Len(t, resp.Errors, 1)

	setResponse := func(asUser, forUser string, shiftIDs ...string) *harness.QLResponse {
		t.Helper()
		ids, err := json.Marshal(append([]string{}, shiftIDs...))
		require.NoError(t, err)
		return h.GraphQLQueryUserT(t, asUser, fmt.Sprintf(`mutation{setScheduleAvailabilityResponse(input:{
			pollID: "%s", userID: "%s", availableShiftIDs: %s, comment: "ok"
		})}`, p.ID, forUser, ids))
	}

	// Answer: users set their own response.
	require.Empty(t, setResponse(h.UUID("rule-user"), h.UUID("rule-user"), p.Shifts[0].ID).Errors)
	// A user can not answer for someone else.
	require.Len(t, setResponse(h.UUID("rule-user"), h.UUID("rot-user"), p.Shifts[0].ID).Errors, 1)
	// An admin can.
	require.Empty(t, setResponse(harness.DefaultGraphQLAdminUserID, h.UUID("rot-user"), p.Shifts[0].ID, p.Shifts[1].ID).Errors)
	// A user that was not asked can not answer.
	require.Len(t, setResponse(h.UUID("other-user"), h.UUID("other-user"), p.Shifts[0].ID).Errors, 1)
	// A shift from outside the poll is rejected.
	require.Len(t, setResponse(h.UUID("rule-user"), h.UUID("rule-user"), h.UUID("not-a-shift")).Errors, 1)

	fetch := func() poll {
		t.Helper()
		resp := h.GraphQLQueryT(t, fmt.Sprintf(`{scheduleAvailabilityPoll(id: "%s"){%s}}`, p.ID, pollFields))
		require.Empty(t, resp.Errors)
		var data struct{ ScheduleAvailabilityPoll poll }
		require.NoError(t, json.Unmarshal(resp.Data, &data))
		return data.ScheduleAvailabilityPoll
	}

	p = fetch()
	for _, r := range p.Responses {
		require.NotNil(t, r.RespondedAt)
		assert.Equal(t, "ok", r.Comment)
		if r.UserID == h.UUID("rule-user") {
			assert.Equal(t, []string{p.Shifts[0].ID}, r.AvailableShiftIDs)
		} else {
			assert.ElementsMatch(t, []string{p.Shifts[0].ID, p.Shifts[1].ID}, r.AvailableShiftIDs)
		}
	}

	// Assign: every shift must be assigned.
	resp = h.GraphQLQueryT(t, fmt.Sprintf(`mutation{applyScheduleAvailabilityPoll(input:{
		pollID: "%s", assignments: [{shiftID: "%s", userID: "%s"}]
	})}`, p.ID, p.Shifts[0].ID, h.UUID("rule-user")))
	require.Len(t, resp.Errors, 1)

	resp = h.GraphQLQueryT(t, fmt.Sprintf(`mutation{applyScheduleAvailabilityPoll(input:{
		pollID: "%s", assignments: [{shiftID: "%s", userID: "%s"}, {shiftID: "%s", userID: "%s"}]
	})}`, p.ID, p.Shifts[0].ID, h.UUID("rule-user"), p.Shifts[1].ID, h.UUID("rot-user")))
	require.Empty(t, resp.Errors)

	p = fetch()
	require.NotNil(t, p.AppliedAt)
	require.NotNil(t, p.ClosedAt)
	require.NotNil(t, p.Shifts[0].AssignedUserID)
	require.NotNil(t, p.Shifts[1].AssignedUserID)
	assert.Equal(t, h.UUID("rule-user"), *p.Shifts[0].AssignedUserID)
	assert.Equal(t, h.UUID("rot-user"), *p.Shifts[1].AssignedUserID)

	// The picks are now a temporary schedule.
	resp = h.GraphQLQueryT(t, fmt.Sprintf(`{schedule(id: "%s"){
		temporarySchedules{start end shifts{start end userID}}
		availabilityPolls{id}
	}}`, h.UUID("sched")))
	require.Empty(t, resp.Errors)
	var sched struct {
		Schedule struct {
			TemporarySchedules []struct {
				Start, End time.Time
				Shifts     []struct {
					Start, End time.Time
					UserID     string
				}
			}
			AvailabilityPolls []struct{ ID string }
		}
	}
	require.NoError(t, json.Unmarshal(resp.Data, &sched))
	require.Len(t, sched.Schedule.AvailabilityPolls, 1)
	require.Len(t, sched.Schedule.TemporarySchedules, 1)
	temp := sched.Schedule.TemporarySchedules[0]
	assert.True(t, temp.Start.Equal(start))
	assert.True(t, temp.End.Equal(end))
	require.Len(t, temp.Shifts, 2)
	assert.Equal(t, h.UUID("rule-user"), temp.Shifts[0].UserID)
	assert.True(t, temp.Shifts[0].End.Equal(mid))
	assert.Equal(t, h.UUID("rot-user"), temp.Shifts[1].UserID)

	// Closed polls do not accept answers, and can not be applied twice.
	require.Len(t, setResponse(h.UUID("rule-user"), h.UUID("rule-user"), p.Shifts[1].ID).Errors, 1)
	resp = h.GraphQLQueryT(t, fmt.Sprintf(`mutation{applyScheduleAvailabilityPoll(input:{
		pollID: "%s", assignments: [{shiftID: "%s", userID: "%s"}, {shiftID: "%s", userID: "%s"}]
	})}`, p.ID, p.Shifts[0].ID, h.UUID("rule-user"), p.Shifts[1].ID, h.UUID("rot-user")))
	require.Len(t, resp.Errors, 1)

	// Deleting the poll leaves the schedule alone.
	resp = h.GraphQLQueryT(t, fmt.Sprintf(`mutation{deleteScheduleAvailabilityPoll(id: "%s")}`, p.ID))
	require.Empty(t, resp.Errors)
	resp = h.GraphQLQueryT(t, fmt.Sprintf(`{schedule(id: "%s"){temporarySchedules{start} availabilityPolls{id}}}`, h.UUID("sched")))
	require.Empty(t, resp.Errors)
	require.NoError(t, json.Unmarshal(resp.Data, &sched))
	assert.Empty(t, sched.Schedule.AvailabilityPolls)
	assert.Len(t, sched.Schedule.TemporarySchedules, 1)
}
