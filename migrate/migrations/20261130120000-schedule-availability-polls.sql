-- +migrate Up
CREATE TABLE schedule_availability_polls(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    schedule_id uuid NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
    note text NOT NULL DEFAULT '',
    respond_by timestamptz,
    created_by uuid REFERENCES users(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    closed_at timestamptz,
    applied_at timestamptz
);

CREATE INDEX idx_schedule_availability_polls_schedule_id ON schedule_availability_polls(schedule_id);

CREATE TABLE schedule_availability_poll_shifts(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    poll_id uuid NOT NULL REFERENCES schedule_availability_polls(id) ON DELETE CASCADE,
    start_time timestamptz NOT NULL,
    end_time timestamptz NOT NULL,
    assigned_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    CHECK (end_time > start_time),
    UNIQUE (poll_id, start_time)
);

CREATE TABLE schedule_availability_poll_responses(
    id bigserial PRIMARY KEY,
    poll_id uuid NOT NULL REFERENCES schedule_availability_polls(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    responded_at timestamptz,
    comment text NOT NULL DEFAULT '',
    available_shift_ids uuid[] NOT NULL DEFAULT '{}',
    UNIQUE (poll_id, user_id)
);

CREATE INDEX idx_schedule_availability_poll_responses_user_id ON schedule_availability_poll_responses(user_id);

-- +migrate Down
DROP TABLE schedule_availability_poll_responses;

DROP TABLE schedule_availability_poll_shifts;

DROP TABLE schedule_availability_polls;

