-- name: HBMgr_FetchFailed :many
-- Marks up to 250 expired heartbeat monitors as unhealthy and returns them.
WITH rows AS (
    SELECT
        id
    FROM
        heartbeat_monitors
    WHERE
        last_state != 'unhealthy'
        AND now() - last_heartbeat >= heartbeat_interval
    LIMIT 250
    FOR UPDATE
        SKIP LOCKED)
UPDATE
    heartbeat_monitors mon
SET
    last_state = 'unhealthy'
FROM
    rows
WHERE
    mon.id = rows.id
RETURNING
    mon.id,
    name,
    service_id,
    last_heartbeat,
    coalesce(additional_details, '') AS additional_details,
    coalesce(muted, '') AS muted;

-- name: HBMgr_FetchHealthy :many
-- Marks up to 250 recovered heartbeat monitors as healthy and returns them.
WITH rows AS (
    SELECT
        id
    FROM
        heartbeat_monitors
    WHERE
        last_state != 'healthy'
        AND now() - last_heartbeat < heartbeat_interval
    LIMIT 250
    FOR UPDATE
        SKIP LOCKED)
UPDATE
    heartbeat_monitors mon
SET
    last_state = 'healthy'
FROM
    rows
WHERE
    mon.id = rows.id
RETURNING
    mon.id,
    service_id;
