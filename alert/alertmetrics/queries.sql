-- name: AlertMetrics_FindMetrics :many
-- Returns the metrics for the given alert IDs. If an alert was closed without being acknowledged, time_to_ack is the same as time_to_close.
SELECT
    alert_id,
    coalesce(time_to_ack, time_to_close)::interval AS time_to_ack,
    time_to_close::interval AS time_to_close,
    escalated,
    closed_at
FROM
    alert_metrics
WHERE
    alert_id = ANY (@alert_ids::bigint[]);
