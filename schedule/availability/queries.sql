-- name: SchedAvailPollCreate :one
-- Creates a new availability poll and returns its ID.
INSERT INTO schedule_availability_polls(schedule_id, note, respond_by, created_by)
    VALUES ($1, $2, $3, $4)
RETURNING
    id;

-- name: SchedAvailPollCountBySchedule :one
-- Returns the number of availability polls for a schedule.
SELECT
    count(*)
FROM
    schedule_availability_polls
WHERE
    schedule_id = $1;

-- name: SchedAvailShiftCreate :exec
-- Adds a shift to an availability poll.
INSERT INTO schedule_availability_poll_shifts(poll_id, start_time, end_time)
    VALUES ($1, $2, $3);

-- name: SchedAvailResponseCreateMany :exec
-- Adds the users being asked to an availability poll.
INSERT INTO schedule_availability_poll_responses(poll_id, user_id)
SELECT
    @poll_id,
    unnest(@user_ids::uuid[]);

-- name: SchedAvailScheduleUserIDs :many
-- Returns the IDs of all users assigned to a schedule, directly or through a rotation.
SELECT
    id
FROM
    users
WHERE
    id = ANY (
        SELECT
            tgt_user_id
        FROM
            schedule_rules
        WHERE
            schedule_rules.schedule_id = $1
            AND tgt_user_id IS NOT NULL
        UNION
        SELECT
            part.user_id
        FROM
            schedule_rules rule
            JOIN rotation_participants part ON part.rotation_id = rule.tgt_rotation_id
        WHERE
            rule.schedule_id = $1);

-- name: SchedAvailExistingUserIDs :many
-- Returns the subset of the provided user IDs that exist.
SELECT
    id
FROM
    users
WHERE
    id = ANY (@user_ids::uuid[]);

-- name: SchedAvailPollFindOne :one
SELECT
    *
FROM
    schedule_availability_polls
WHERE
    id = $1;

-- name: SchedAvailPollFindOneForUpdate :one
SELECT
    *
FROM
    schedule_availability_polls
WHERE
    id = $1
FOR UPDATE;

-- name: SchedAvailPollFindManyBySchedule :many
SELECT
    *
FROM
    schedule_availability_polls
WHERE
    schedule_id = $1
ORDER BY
    created_at DESC,
    id;

-- name: SchedAvailShiftFindManyByPolls :many
SELECT
    id,
    poll_id,
    start_time,
    end_time,
    assigned_user_id
FROM
    schedule_availability_poll_shifts
WHERE
    poll_id = ANY (@poll_ids::uuid[])
ORDER BY
    start_time;

-- name: SchedAvailResponseFindManyByPolls :many
SELECT
    resp.poll_id,
    resp.user_id,
    resp.responded_at,
    resp.comment,
    resp.available_shift_ids
FROM
    schedule_availability_poll_responses resp
    JOIN users usr ON usr.id = resp.user_id
WHERE
    resp.poll_id = ANY (@poll_ids::uuid[])
ORDER BY
    lower(usr.name),
    resp.user_id;

-- name: SchedAvailResponseSet :execrows
-- Records a user's answer to an availability poll.
UPDATE
    schedule_availability_poll_responses
SET
    responded_at = now(),
    comment = @comment,
    available_shift_ids = @available_shift_ids::uuid[]
WHERE
    poll_id = @poll_id
    AND user_id = @user_id;

-- name: SchedAvailPollClose :exec
-- Closes an availability poll, no further answers are accepted.
UPDATE
    schedule_availability_polls
SET
    closed_at = now()
WHERE
    id = $1
    AND closed_at IS NULL;

-- name: SchedAvailPollSetApplied :exec
-- Marks an availability poll as applied to its schedule (and closed).
UPDATE
    schedule_availability_polls
SET
    applied_at = now(),
    closed_at = coalesce(closed_at, now())
WHERE
    id = $1;

-- name: SchedAvailShiftSetAssigned :exec
-- Records the user assigned to a shift when the poll is applied.
UPDATE
    schedule_availability_poll_shifts
SET
    assigned_user_id = @assigned_user_id
WHERE
    id = @id
    AND poll_id = @poll_id;

-- name: SchedAvailPollDelete :exec
DELETE FROM schedule_availability_polls
WHERE id = $1;

