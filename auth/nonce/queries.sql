-- name: NonceConsume :execrows
-- Records the use of a nonce value. Returns 1 row affected the first time an ID is used, and 0 after that.
INSERT INTO auth_nonce(id)
    VALUES ($1)
ON CONFLICT
    DO NOTHING;

-- name: NonceCleanup :exec
-- Deletes nonce values older than a week.
DELETE FROM auth_nonce
WHERE created_at < now() - '1 week'::interval;
