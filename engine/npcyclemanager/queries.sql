-- name: NPCycle_QueueMessages :many
-- Adds messages for notification rules whose delay is between the last tick and now.
--
-- Example:
-- - policy started at 1:00
-- - notifications were sent for 0-minute at 1:00:15 (last tick = 1:00:15)
-- - at 1:01:15 only notification rules with delays between 15 and 75 seconds would be processed/sent
-- Note: since delays are in minutes, the above example would just send the 1 minute rules (60 seconds)
--
-- Returns the user and alert for each cycle that started but had no first notification sent.
WITH lock_cycles AS (
    SELECT
        id,
        alert_id,
        user_id,
        started_at,
        last_tick
    FROM
        notification_policy_cycles
    WHERE
        last_tick ISNULL
        OR last_tick < now() - '1 minute'::interval
    ORDER BY
        last_tick NULLS FIRST,
        started_at
    FOR UPDATE
        SKIP LOCKED
    LIMIT 1250
),
deleted AS (
    DELETE FROM notification_policy_cycles cycle USING alerts a, lock_cycles LOCK
    WHERE a.status != 'triggered'
        AND a.id = cycle.alert_id
        AND cycle.id = LOCK.id
        AND (
            -- closing always cancels pending notifications
            a.status = 'closed'
            -- not a multi-ack cycle, so acking cancels it as usual
            OR NOT cycle.multi_ack
            -- ...or this cycle's own user has already acknowledged since
            -- it started; no need to keep paging them.
            OR EXISTS (
                SELECT
                    1
                FROM
                    alert_logs alog
                WHERE
                    alog.alert_id = cycle.alert_id
                    AND alog.event = 'acknowledged'
                    AND alog.sub_user_id = cycle.user_id
                    AND alog.timestamp > cycle.started_at))
    RETURNING
        cycle.id
),
process_cycles AS (
    SELECT
        *
    FROM
        lock_cycles LOCK
    WHERE
        NOT EXISTS (
            SELECT
                NULL
            FROM
                deleted del
            WHERE
                LOCK.id = del.id)
),
inserted AS (
INSERT INTO outgoing_messages(message_type, contact_method_id, alert_id, cycle_id, user_id, service_id, escalation_policy_id)
    SELECT DISTINCT
        cast('alert_notification' AS enum_outgoing_messages_type),
        rule.contact_method_id,
        cycle.alert_id,
        cycle.id,
        rule.user_id,
        a.service_id,
        svc.escalation_policy_id
    FROM
        process_cycles cycle
        JOIN alerts a ON a.id = cycle.alert_id
        JOIN services svc ON svc.id = a.service_id
        JOIN user_notification_rules rule ON rule.user_id = cycle.user_id
            AND (cycle.last_tick ISNULL
                OR concat(rule.delay_minutes, ' minutes')::interval > (cycle.last_tick - cycle.started_at))
            AND concat(rule.delay_minutes, ' minutes')::interval <= (now() - cycle.started_at)
    RETURNING
        cycle_id
),
no_first_notif_sent AS (
    SELECT
        user_id,
        alert_id
    FROM
        process_cycles
    WHERE
        last_tick ISNULL
        AND id NOT IN (
            SELECT
                cycle_id
            FROM
                inserted)
),
UPDATE AS (
    UPDATE
        notification_policy_cycles
    SET
        last_tick = greatest(last_tick, now())
    WHERE
        id IN (
            SELECT
                id
            FROM
                process_cycles))
SELECT
    user_id,
    alert_id
FROM
    no_first_notif_sent;
