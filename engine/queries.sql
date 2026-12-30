-- name: EngineGetSignalParams :one
-- Get a pending signal's rendered params.
SELECT
    params
FROM
    pending_signals
WHERE
    message_id = $1;

-- name: EngineIsKnownDest :one
-- Check if a destination is known in user_contact_methods or notification_channels table.
SELECT
    EXISTS (
        SELECT
        FROM
            user_contact_methods uc
        WHERE
            uc.dest = $1
            AND uc.disabled = FALSE)
    OR EXISTS (
        SELECT
        FROM
            notification_channels nc
        WHERE
            nc.dest = $1);


-- name: EngineFindCallback :one
-- Get the outgoing message for a callback ID.
SELECT
    id,
    alert_id,
    service_id,
    contact_method_id,
    created_at
FROM
    outgoing_messages
WHERE
    id = $1;

-- name: EngineTrackStatus :exec
-- Subscribe a destination to status updates for an alert.
INSERT INTO alert_status_subscriptions(channel_id, contact_method_id, alert_id, last_alert_status)
    VALUES ($1, $2, $3, 'triggered');
